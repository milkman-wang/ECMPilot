// SPDX-License-Identifier: GPL-3.0-only

package main

import (
	"fmt"
	"net/netip"
	"regexp"
	"slices"
	"strconv"
	"strings"
)

// The logical WAN is a label. The actual post-routing match is its L3 device.
// Named sections provide stable kernel object names across UCI reordering.
type endpoint struct {
	device  string
	address string
	port    int
}
type config struct {
	endpoint
	name, wan, mode, pilotSource string
	strategy                     string
	exclude                      string
	preferred                    *excludedPorts
	validate                     bool
	floor                        int
	// Optional idle TCP endpoint that keeps upstream NAT mappings alive.
	anchor netip.AddrPort
}

var sectionName = regexp.MustCompile("^[a-zA-Z0-9_]{1,32}$")
var ifname = regexp.MustCompile("^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,14}$")
var fakeRange = netip.MustParsePrefix("198.18.0.0/15")

func loadConfig() ([]config, error) {
	text, err := command("", "uci", "-q", "show", "ecmp_optimizer")
	if err != nil {
		return nil, err
	}
	return parseConfig(text)
}

func parseConfig(text string) ([]config, error) {
	sections := map[string]map[string]string{}
	var names []string
	for _, line := range strings.Split(strings.TrimSpace(text), "\n") {
		key, val, ok := strings.Cut(line, "=")
		name, opt, _ := strings.Cut(strings.TrimPrefix(key, "ecmp_optimizer."), ".")
		if !ok || !sectionName.MatchString(name) {
			return nil, fmt.Errorf("expected named UCI sections")
		}
		if sections[name] == nil {
			sections[name] = map[string]string{}
			names = append(names, name)
		}
		sections[name][opt] = strings.Trim(val, "'")
	}
	main := sections["main"]
	if main["enabled"] != "1" || main[""] != "service" {
		return nil, fmt.Errorf("service disabled")
	}
	preferred, err := parsePreferred(main["exclude_preferred_ports"])
	if err != nil {
		return nil, err
	}
	seen := map[endpoint]bool{}
	var cfg []config
	for _, name := range names {
		v := sections[name]
		if name == "main" || v["enabled"] == "0" {
			continue
		}
		c := config{name: name, wan: v["wan"], mode: v["mode"], pilotSource: v["pilot_source"]}
		c.exclude = v["exclude_ports"]
		if n := v["validation_batches"]; n != "" && n != strconv.Itoa(studyCycles) {
			return nil, fmt.Errorf("%s: invalid validation_batches", name)
		}
		c.validate = v["validation_batches"] != ""
		c.strategy = v["strategy"]
		if c.strategy == "" {
			c.strategy = "auto"
		}
		if c.strategy != "auto" && c.strategy != "percentile" {
			return nil, fmt.Errorf("%s: invalid strategy", name)
		}
		c.preferred = preferred
		if _, err := ordinaryRanges(c.exclude); err != nil {
			return nil, fmt.Errorf("%s: %w", name, err)
		}
		c.device = v["device"]
		c.address = v["address"]
		c.port, _ = strconv.Atoi(v["port"])
		size := v["stock"]
		if size == "" {
			size = main["stock"]
		}
		c.floor, _ = strconv.Atoi(size)
		if c.mode == "" {
			c.mode = main["mode"]
			if c.mode == "" {
				c.mode = "live"
			}
		}
		a, err := netip.ParseAddr(c.address)
		if v[""] != "target" || !sectionName.MatchString(c.wan) || !ifname.MatchString(c.device) || err != nil || !a.Is4() || !a.IsGlobalUnicast() || fakeRange.Contains(a) ||
			c.port < 1 || c.port > 65535 || seen[c.endpoint] || !slices.Contains([]int{32, 64, 128}, c.floor) ||
			!slices.Contains([]string{"pilot", "live", "observe"}, c.mode) {
			return nil, fmt.Errorf("invalid or duplicate target %s", name)
		}
		if c.pilotSource != "" {
			if p, e := netip.ParseAddr(c.pilotSource); e != nil || !p.Is4() || !p.IsGlobalUnicast() {
				return nil, fmt.Errorf("invalid pilot source %s", name)
			}
		}
		if raw := v["anchor"]; raw != "" {
			a, err := netip.ParseAddrPort(raw)
			if ip := a.Addr(); err != nil || !ip.Is4() || !ip.IsGlobalUnicast() || fakeRange.Contains(ip) || a.Port() == 0 {
				return nil, fmt.Errorf("invalid anchor %s", name)
			}
			c.anchor = a
		}
		seen[c.endpoint] = true
		cfg = append(cfg, c)
	}
	// Conntrack attributes a tuple to a target by server address and port.
	// An anchor sharing them would also collide with business connections.
	for _, c := range cfg {
		for _, t := range cfg {
			if c.anchor.IsValid() && c.anchor == netip.AddrPortFrom(netip.MustParseAddr(t.address), uint16(t.port)) {
				return nil, fmt.Errorf("%s: anchor must differ from every target endpoint", c.name)
			}
		}
	}
	return cfg, nil
}
