// SPDX-License-Identifier: GPL-3.0-only

package main

import (
	"errors"
	"fmt"
	"net"
	"net/netip"
	"syscall"
	"time"
)

// An upstream NAT with endpoint-independent mapping keeps the public port of
// an internal port only while one of its sessions lives. A closed probe loses
// it within seconds, long before the port can be retested or issued. An
// anchor is an idle connection from the same source port to a separate
// endpoint. It opens before the first probe and stays while any measurement
// of the port can still be used, so later connections keep the measured
// public port. Losing it voids the measurement.

// Bound idle connections, Conntrack entries and upstream mappings for each
// egress address and anchor endpoint.
const anchorLimit = 256

type anchorGroup struct {
	device, local string
	remote        netip.AddrPort
}

type anchorKey struct {
	anchorGroup
	port int
}

// The first probe of a port waits while its anchor connects. Until that
// result arrives conn is nil and no probe may use the key.
type anchorConn struct {
	conn   *net.TCPConn
	closed bool
}

// Targets on the same egress address and anchor endpoint share connections.
// A second connection from the same port would repeat the 5-tuple.
type anchorSet map[anchorKey]*anchorConn

type anchorStats struct {
	opened, failed, lost, limited int
}

func (d *daemon) anchorScope() (anchorGroup, bool) {
	return anchorGroup{d.cfg.device, d.link.ip, d.cfg.anchor}, d.cfg.anchor.IsValid()
}

func anchoredKind(kind string) bool { return kind == explore || kind == recheck }

// A measurement remains usable only while the anchor it used is open.
func (d *daemon) anchorLive(port int) bool {
	g, ok := d.anchorScope()
	if !ok {
		return true
	}
	a := d.held[anchorKey{g, port}]
	return a != nil && a.conn != nil
}

func (s anchorSet) count(g anchorGroup) int {
	n := 0
	for k := range s {
		if k.anchorGroup == g {
			n++
		}
	}
	return n
}

func dialAnchor(w link, device string, remote netip.AddrPort, port int) (*net.TCPConn, error) {
	d := net.Dialer{
		Timeout:   2 * time.Second,
		LocalAddr: &net.TCPAddr{IP: net.ParseIP(w.ip), Port: port},
		// Keep the upstream session active and notice a silent loss.
		KeepAliveConfig: net.KeepAliveConfig{Enable: true, Idle: 30 * time.Second, Interval: 10 * time.Second, Count: 3},
		Control:         probeSocket(device),
	}
	c, err := d.Dial("tcp4", remote.String())
	if err != nil {
		return nil, err
	}
	return c.(*net.TCPConn), nil
}

// Read without blocking and discard any data, so a banner cannot hide a
// later end of stream. A reset or keepalive timeout also ends the anchor.
func (a *anchorConn) alive() bool {
	raw, err := a.conn.SyscallConn()
	if err != nil {
		return false
	}
	ok := false
	err = raw.Read(func(fd uintptr) bool {
		var b [512]byte
		for range 16 {
			n, _, e := syscall.Recvfrom(int(fd), b[:], syscall.MSG_DONTWAIT)
			if e == nil && n > 0 {
				continue
			}
			ok = e == syscall.EAGAIN || e == syscall.EINTR
			return true
		}
		ok = true
		return true
	})
	return err == nil && ok
}

// Reset instead of FIN: no TIME_WAIT blocks the 5-tuple and both sides
// release the upstream session promptly.
func (a *anchorConn) close() {
	a.closed = true
	if a.conn != nil {
		a.conn.SetLinger(0)
		a.conn.Close()
	}
}

// Ports whose measurements may still be used: queued or pending probes,
// discoveries awaiting a retest, inventory and published keys.
func (d *daemon) anchorWanted(now int64, want map[int]bool) {
	for _, j := range d.queue {
		if anchoredKind(j.Kind) {
			want[j.Port] = true
		}
	}
	for p, a := range d.pending {
		if anchoredKind(a.Kind) {
			want[p] = true
		}
	}
	for _, v := range d.rank.seed {
		want[v.port] = true
	}
	for _, v := range d.rank.retest {
		want[v.port] = true
	}
	// Expiry is pruned while scheduling, which a resource pause suspends.
	for _, p := range d.rank.waiting {
		if now-d.ports[p-lowPort].at < ttl-45 {
			want[p] = true
		}
	}
	for i, q := range d.ports {
		if q.good(now) {
			want[lowPort+i] = true
		}
	}
	for _, p := range d.slots[d.head:] {
		if p != 0 {
			want[p] = true
		}
	}
	if s := d.study; s != nil {
		if s.choosing {
			// Seeds matter only until the discovery round is graded.
			for _, v := range s.seeds {
				want[v.Port] = true
			}
		}
		for _, c := range s.waiting {
			if now-c.Initial.At/1000 < ttl-45 {
				want[c.Initial.Port] = true
			}
		}
		for _, z := range s.assigned {
			want[z.Initial.Port] = true
		}
	}
}

// Drop discoveries and study candidates of a port without grading them.
func (d *daemon) forget(port int) {
	if port < lowPort || port > lastPort {
		return
	}
	var x excludedPorts
	x.mask[port-lowPort], x.count = true, 1
	d.rank.exclude(&x)
	if s := d.study; s != nil {
		s.remove(&x)
		// The last candidates may vanish between study batches.
		if s.Cycle >= studyCycles && !d.studying && len(s.waiting) == 0 && len(s.assigned) == 0 {
			s.Done = true
		}
	}
}

// The upstream mapping of a port without its anchor is unknown. Forget the
// measurement and let the port return as a fresh candidate after cooldown.
func (d *daemon) unanchor(port int, now int64) {
	if port < lowPort || port > lastPort {
		return
	}
	d.forget(port)
	for i := 0; i < len(d.queue); i++ {
		if d.queue[i].Port == port {
			d.queue = append(d.queue[:i], d.queue[i+1:]...)
			delete(d.reserved, port)
			i--
		}
	}
	q := &d.ports[port-lowPort]
	q.ms, q.at = 0, 0
	d.mark(port, now+cooldown)
}

// Decide whether a probe may start now. The first probe of a port opens its
// anchor as a separate start and stays queued. A retest is only meaningful
// on the anchor of the discovery. Wait while the anchor connects; skip drops
// the job.
func (s *scheduler) admitAnchor(ds []*daemon, d *daemon, j job, now int64) (a *anchorConn, open, wait, skip bool) {
	g, ok := d.anchorScope()
	if !ok || !anchoredKind(j.Kind) {
		return nil, false, false, false
	}
	key := anchorKey{g, j.Port}
	a = s.held[key]
	switch {
	case a != nil && a.conn == nil:
		return nil, false, true, false
	case a != nil && !a.alive():
		s.lose(ds, key, now)
		return nil, false, false, true
	case a != nil:
		return a, false, false, false
	case j.Kind == recheck:
		d.unanchor(j.Port, now)
		return nil, false, false, true
	case s.held.count(g) >= anchorLimit:
		d.anchoring.limited++
		return nil, false, false, true
	}
	a = &anchorConn{}
	s.held[key] = a
	return a, true, false, false
}

func (e *engine) resolveAnchor(r result) {
	d := r.owner
	d.opening--
	g, _ := d.anchorScope()
	key := anchorKey{g, r.port}
	a := e.held[key]
	if r.err != nil {
		if a != nil && a.conn == nil {
			delete(e.held, key)
		}
		// The probe was never sent. Every target waiting on the same tuple
		// drops it and cools the port. An unreachable endpoint backs off
		// like the target. A local bind conflict only cools the port.
		now := time.Now().Unix()
		d.anchoring.failed++
		for _, other := range e.targets {
			if h, ok := other.anchorScope(); ok && h == g && other != d {
				other.unanchor(r.port, now)
			}
		}
		d.unanchor(r.port, now)
		if !errors.Is(r.err, syscall.EADDRINUSE) && !errors.Is(r.err, syscall.EADDRNOTAVAIL) {
			if d.failures++; d.failures >= 3 {
				d.retryAfter = now + interval
				d.failures = 0
			}
		}
		return
	}
	if a == nil || a.conn != nil || a.closed {
		r.anchor.Close()
		return
	}
	a.conn = r.anchor
	d.anchoring.opened++
}

// Close a lost anchor and void the port in every target of its group.
func (s *scheduler) lose(ds []*daemon, key anchorKey, now int64) {
	if a := s.held[key]; a != nil {
		a.close()
	}
	delete(s.held, key)
	for _, d := range ds {
		if g, ok := d.anchorScope(); ok && g == key.anchorGroup {
			d.anchoring.lost++
			d.unanchor(key.port, now)
		}
	}
}

// Before publishing, void every measurement that depended on a lost anchor.
func (e *engine) checkAnchors(now int64) {
	for key, a := range e.held {
		if a.conn != nil && !a.alive() {
			e.lose(e.targets, key, now)
		}
	}
}

// After scheduling, close anchors that no target in the group still needs.
func (e *engine) releaseAnchors(now int64) {
	want := map[anchorGroup]map[int]bool{}
	for _, d := range e.targets {
		if g, ok := d.anchorScope(); ok {
			if want[g] == nil {
				want[g] = map[int]bool{}
			}
			d.anchorWanted(now, want[g])
		}
	}
	for key, a := range e.held {
		if a.conn != nil && !want[key.anchorGroup][key.port] {
			a.close()
			delete(e.held, key)
			// Expired entries must not be retested on a later anchor.
			for _, d := range e.targets {
				if g, ok := d.anchorScope(); ok && g == key.anchorGroup {
					d.forget(key.port)
				}
			}
		}
	}
}

func (e *engine) closeAnchors() {
	for key, a := range e.held {
		a.close()
		delete(e.held, key)
	}
}

func (d *daemon) anchorStatus() map[string]any {
	g, _ := d.anchorScope()
	open := 0
	for k, a := range d.held {
		if k.anchorGroup == g && a.conn != nil {
			open++
		}
	}
	return map[string]any{
		"endpoint": d.cfg.anchor.String(), "open": open, "limit": anchorLimit,
		"opened": d.anchoring.opened, "failed": d.anchoring.failed, "lost": d.anchoring.lost, "limited": d.anchoring.limited,
	}
}

// Pin the anchor to its local port, as the probe rule does for the target.
// Otherwise a tuple clash could move it to another public mapping.
func anchorRule(g anchorGroup) string {
	return fmt.Sprintf("add rule %s isolate oifname %q ip daddr %s tcp dport %d meta iif 0 meta mark %d ip saddr %s counter snat to %s : tcp sport\n",
		table, g.device, g.remote.Addr(), g.remote.Port(), probeMark, g.local, g.local)
}
