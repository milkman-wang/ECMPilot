// SPDX-License-Identifier: GPL-3.0-only

// A closed-loop TCP echo fixture for two isolated network namespaces.
package main

import (
	"bufio"
	"fmt"
	"net"
	"os"
	"strconv"
	"time"
)

const endpoint = "192.0.2.20:443"

func check(err error) {
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func serve() {
	_, err := net.InterfaceByName("srvpeer")
	check(err)
	l, err := net.Listen("tcp4", endpoint)
	check(err)
	fmt.Println("READY")
	for id := 1; ; id++ {
		c, err := l.Accept()
		check(err)
		go func(c net.Conn, id int) {
			defer c.Close()
			scan := bufio.NewScanner(c)
			for scan.Scan() {
				if _, err := fmt.Fprintf(c, "%s %d %s\n", c.RemoteAddr(), id, scan.Text()); err != nil {
					return
				}
			}
		}(c, id)
	}
}

func main() {
	if len(os.Args) == 2 && os.Args[1] == "serve" {
		serve()
		return
	}
	if len(os.Args) != 3 || (os.Args[1] != "once" && os.Args[1] != "hold") {
		os.Exit(2)
	}
	_, err := net.InterfaceByName("lanpeer")
	check(err)
	port, err := strconv.Atoi(os.Args[2])
	check(err)
	d := net.Dialer{Timeout: 8 * time.Second, LocalAddr: &net.TCPAddr{IP: net.ParseIP("203.0.113.2"), Port: port}}
	c, err := d.Dial("tcp4", endpoint)
	check(err)
	defer c.Close()
	in := bufio.NewReader(c)
	for seq := 1; ; seq++ {
		check(c.SetDeadline(time.Now().Add(8 * time.Second)))
		_, err = fmt.Fprintln(c, seq)
		check(err)
		line, err := in.ReadString('\n')
		check(err)
		var remote string
		var id, got int
		_, err = fmt.Sscan(line, &remote, &id, &got)
		check(err)
		if got != seq {
			os.Exit(3)
		}
		fmt.Println(remote, id, seq)
		if os.Args[1] == "once" {
			return
		}
		time.Sleep(time.Second)
	}
}
