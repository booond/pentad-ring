PREFIX ?= /usr/local
DESTDIR ?=
SHARE = $(DESTDIR)$(PREFIX)/share

install:
	install -Dm755 bin/pentad-ring $(DESTDIR)$(PREFIX)/bin/pentad-ring
	cd shell && find . -type f -exec install -Dm644 {} $(SHARE)/pentad-ring/shell/{} \;
	install -Dm644 -t $(SHARE)/licenses/pentad-ring LICENSE NOTICE TRADEMARK.md LICENSES/material-symbols-Apache-2.0.txt

uninstall:
	rm -f $(DESTDIR)$(PREFIX)/bin/pentad-ring
	rm -rf $(SHARE)/pentad-ring $(SHARE)/licenses/pentad-ring

test:
	node --test tests/*.test.mjs

.PHONY: install uninstall test
