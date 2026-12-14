(function () {
	'use strict';

	var root = document.documentElement;

	// Theme toggle: an explicit choice is stored; otherwise follow the OS setting
	var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

	function getTheme() {
		return root.getAttribute('data-theme') || (darkQuery.matches ? 'dark' : 'light');
	}

	function notifyThemeChange() {
		document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: getTheme() } }));
	}

	document.querySelectorAll('[data-theme-toggle]').forEach(function (button) {
		button.addEventListener('click', function () {
			var theme = getTheme() === 'dark' ? 'light' : 'dark';
			root.setAttribute('data-theme', theme);
			try {
				localStorage.setItem('theme', theme);
			} catch (e) {}
			notifyThemeChange();
		});
	});

	darkQuery.addEventListener('change', notifyThemeChange);

	// Mobile navigation
	var header = document.querySelector('[data-header]'),
		navToggle = document.querySelector('[data-nav-toggle]');

	if (navToggle) {
		navToggle.addEventListener('click', function () {
			var isOpen = header.classList.toggle('is-open');
			navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
		});
	}

	// Header gets a shadow once the page scrolls
	function updateHeader() {
		header.classList.toggle('is-scrolled', window.scrollY > 8);
	}
	if (header) {
		updateHeader();
		window.addEventListener('scroll', updateHeader, { passive: true });
	}

	// Reveal elements as they scroll into view (has-reveal is set in <head>)
	var revealNodes = document.querySelectorAll('.reveal');
	if (root.classList.contains('has-reveal')) {
		var revealObserver = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.isIntersecting) {
					entry.target.classList.add('is-visible');
					revealObserver.unobserve(entry.target);
				}
			});
		}, { rootMargin: '0px 0px -40px 0px', threshold: 0.05 });
		revealNodes.forEach(function (node) {
			revealObserver.observe(node);
		});
	}

	// Table of contents, built from the h1-h3 headings. The layout only has
	// a TOC element for posts with enough sections.
	var prose = document.querySelector('[data-prose]'),
		toc = document.querySelector('[data-toc]');

	if (prose && toc) {
		var headings = prose.querySelectorAll(':scope > h1[id], :scope > h2[id], :scope > h3[id]');
		if (headings.length > 0) {
			var tocList = toc.querySelector('ol'),
				tocLinks = {},
				headingLevels = Array.prototype.map.call(headings, function (heading) {
					return parseInt(heading.tagName.charAt(1), 10);
				}),
				topLevel = Math.min.apply(Math, headingLevels);

			headings.forEach(function (heading, index) {
				var item = document.createElement('li'),
					link = document.createElement('a');
				// Indent relative to the highest heading level in the post
				item.className = 'post-toc-depth-' + (headingLevels[index] - topLevel);
				link.href = '#' + heading.id;
				link.textContent = heading.textContent;
				item.appendChild(link);
				tocList.appendChild(item);
				tocLinks[heading.id] = link;
			});
			toc.hidden = false;

			var tocObserver = new IntersectionObserver(function (entries) {
				entries.forEach(function (entry) {
					if (entry.isIntersecting) {
						Object.keys(tocLinks).forEach(function (id) {
							tocLinks[id].classList.toggle('is-active', id === entry.target.id);
						});
					}
				});
			}, { rootMargin: '0px 0px -70% 0px' });
			headings.forEach(function (heading) {
				tocObserver.observe(heading);
			});
		}
	}

	// Copy buttons for code blocks
	var copyIcon = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

	document.querySelectorAll('.prose div.highlighter-rouge').forEach(function (block) {
		var code = block.querySelector('pre code');
		if (!code || !navigator.clipboard) {
			return;
		}

		var button = document.createElement('button');
		button.type = 'button';
		button.className = 'code-copy';
		button.innerHTML = copyIcon + '<span>Copy</span>';
		button.addEventListener('click', function () {
			navigator.clipboard.writeText(code.innerText).then(function () {
				button.querySelector('span').textContent = 'Copied!';
				setTimeout(function () {
					button.querySelector('span').textContent = 'Copy';
				}, 1500);
			});
		});
		block.appendChild(button);
	});

	// Contact form: submit in the background, then show the result
	var contactForm = document.querySelector('[data-contact-form]');

	if (contactForm) {
		var successNode = document.querySelector('[data-contact-success]'),
			errorNode = document.querySelector('[data-contact-error]');

		contactForm.addEventListener('submit', function (event) {
			event.preventDefault();

			var submitButton = contactForm.querySelector('button[type=submit]'),
				action = contactForm.action +
					'?REDIRECT=' +
					'&SUBJECT=' + encodeURIComponent(contactForm.getAttribute('data-subject')) +
					'&SENDER=' + encodeURIComponent(contactForm.elements.name.value + ' <noreply@mullie.eu>') +
					'&REPLY_TO=' + encodeURIComponent(contactForm.elements.email.value);

			successNode.hidden = true;
			errorNode.hidden = true;
			submitButton.disabled = true;
			contactForm.classList.add('is-busy');

			fetch(action, { method: 'POST', body: new URLSearchParams(new FormData(contactForm)) })
				.then(function (response) {
					if (!response.ok) {
						throw new Error(response.statusText);
					}
					contactForm.reset();
					successNode.hidden = false;
				})
				.catch(function () {
					errorNode.hidden = false;
				})
				.then(function () {
					submitButton.disabled = false;
					contactForm.classList.remove('is-busy');
				});
		});
	}
}());
