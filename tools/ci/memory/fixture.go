// SPDX-License-Identifier: GPL-3.0-only
// This helper runs only inside the disposable, NIC-free OpenWrt guest.
package main

import (
	"bufio"
	"errors"
	"fmt"
	"net"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"
)

const endpoint = "192.0.2.20:443"

func check(err error) {
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func serve(port string) {
	listener, err := net.Listen("tcp4", "192.0.2.20:"+port)
	check(err)
	fmt.Println("READY", port)
	for id := 1; ; id++ {
		c, err := listener.Accept()
		check(err)
		go func(c net.Conn, id int) {
			defer c.Close()
			peer := c.RemoteAddr().String()
			fmt.Println("ACCEPT", id, peer, time.Now().UnixMilli())
			lines := bufio.NewScanner(c)
			for lines.Scan() {
				if _, err := fmt.Fprintln(c, peer, id, lines.Text()); err != nil {
					return
				}
			}
		}(c, id)
	}
}

func client(source string, port int, hold bool) error {
	local := &net.TCPAddr{IP: net.ParseIP(source), Port: port}
	d := net.Dialer{LocalAddr: local, Timeout: 5 * time.Second}
	conn, err := d.Dial("tcp4", endpoint)
	if err != nil {
		return err
	}
	defer conn.Close()
	in := bufio.NewReader(conn)
	var identity string
	for n := 1; ; n++ {
		if err := conn.SetDeadline(time.Now().Add(5 * time.Second)); err != nil {
			return err
		}
		if _, err := fmt.Fprintln(conn, n); err != nil {
			return err
		}
		resp, err := in.ReadString('\n')
		if err != nil {
			return err
		}
		fields := strings.Fields(resp)
		if len(fields) != 3 || fields[2] != strconv.Itoa(n) {
			return errors.New("unexpected heartbeat")
		}
		peer := fields[0] + " " + fields[1]
		if n > 1 && identity != peer {
			return errors.New("peer changed")
		}
		identity = peer
		fmt.Println("OK", conn.LocalAddr(), identity, n)
		if !hold {
			return nil
		}
		time.Sleep(time.Second)
	}
}

func burst() {
	var wg sync.WaitGroup
	for range 72 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			check(client("203.0.113.2", 0, false))
		}()
	}
	wg.Wait()
}

func memory() (total, available int) {
	b, err := os.ReadFile("/proc/meminfo")
	check(err)
	for _, line := range strings.Split(string(b), "\n") {
		f := strings.Fields(line)
		if len(f) > 1 {
			switch f[0] {
			case "MemTotal:":
				total, err = strconv.Atoi(f[1])
			case "MemAvailable:":
				available, err = strconv.Atoi(f[1])
			}
			check(err)
		}
	}
	return
}

func exists(name string) bool {
	_, err := os.Stat(name)
	return err == nil
}

func pressure(warn, stop int) error {
	const floor = 24 * 1024 // KiB. Abort and return all pages before hitting this reserve.
	total, free := memory()
	if total <= 192*1024 || total > 1024*1024 || free <= warn ||
		stop < 32*1024 || warn != 2*stop || warn > 256*1024 || !exists("pressure-ok") {
		return errors.New("unsafe guest memory limits")
	}
	var pages [][]byte
	defer func() {
		for _, p := range pages {
			syscall.Munmap(p)
		}
	}()
	deadline := time.Now().Add(115 * time.Second)
	last := time.Time{}
	for time.Now().Before(deadline) {
		if exists("release") {
			return nil
		}
		totalNow, available := memory()
		if totalNow != total || available <= floor+1024 {
			return errors.New("guest memory reserve reached")
		}
		limit := warn
		if exists("hard") {
			limit = stop
		}
		// Keep allocations small and leave room for short-lived counters and helpers.
		target := limit - 2*1024
		if time.Since(last) >= time.Second {
			fmt.Println(time.Now().Unix(), limit, available, len(pages)*512)
			last = time.Now()
		}
		if available < target-1024 && len(pages) > 0 {
			i := len(pages) - 1
			if err := syscall.Munmap(pages[i]); err != nil {
				return err
			}
			pages = pages[:i]
		} else if available > target+512 {
			if (len(pages)+1)*512 > total-floor {
				return errors.New("allocation ceiling reached")
			}
			b, err := syscall.Mmap(-1, 0, 512*1024, syscall.PROT_READ|syscall.PROT_WRITE, syscall.MAP_PRIVATE|syscall.MAP_ANON)
			if err != nil {
				return err
			}
			for i := 0; i < len(b); i += os.Getpagesize() {
				b[i] = 1
			}
			pages = append(pages, b)
		}
		time.Sleep(12 * time.Millisecond)
	}
	return errors.New("pressure test watchdog expired")
}

func main() {
	wd, err := os.Getwd()
	check(err)
	devices, err := filepath.Glob("/sys/class/net/*/device")
	check(err)
	if len(os.Args) < 2 || wd != "/root/ci" || !exists("/etc/openwrt_release") ||
		!exists("/sys/class/block/vdc") || len(devices) != 0 {
		check(errors.New("missing isolated guest"))
	}
	switch os.Args[1] {
	case "serve", "second":
		if os.Args[1] == "serve" {
			serve("443")
		} else {
			serve("444")
		}
	case "ordinary":
		check(client("203.0.113.2", 32501, true))
	case "preferred":
		check(client("203.0.113.2", 32502, true))
	case "other":
		check(client("203.0.113.3", 32503, false))
	case "once":
		check(client("203.0.113.2", 0, false))
	case "burst":
		burst()
	case "pressure":
		if len(os.Args) != 4 {
			check(errors.New("expected two memory thresholds in KiB"))
		}
		warn, err := strconv.Atoi(os.Args[2])
		check(err)
		stop, err := strconv.Atoi(os.Args[3])
		check(err)
		check(pressure(warn, stop))
	default:
		check(errors.New("invalid fixture command"))
	}
}
