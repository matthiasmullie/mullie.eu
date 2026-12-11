'use strict';

var placesMap = {
	map: null,
	node: null,

	getScheme: function () {
		var theme = document.documentElement.getAttribute('data-theme');
		if (theme === 'light' || theme === 'dark') {
			return theme;
		}
		return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
	},

	getStyles: function (scheme) {
		var dark = scheme === 'dark',
			land = dark ? '#1c232a' : '#fbf8f5',
			water = dark ? '#11161a' : '#f3e6dc',
			border = dark ? '#4a5560' : '#d9c8bb',
			label = dark ? '#8d98a3' : '#8a7a6e';

		return [
			{ elementType: 'geometry', stylers: [{ color: land }] },
			{ elementType: 'labels.text.stroke', stylers: [{ visibility: 'off' }] },
			{ elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
			{ featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: border }] },
			{ featureType: 'administrative', elementType: 'labels.text.fill', stylers: [{ color: label }] },
			{ featureType: 'administrative.land_parcel', stylers: [{ visibility: 'off' }] },
			{ featureType: 'administrative.neighborhood', stylers: [{ visibility: 'off' }] },
			{ featureType: 'poi', stylers: [{ visibility: 'off' }] },
			{ featureType: 'road', stylers: [{ visibility: 'off' }] },
			{ featureType: 'transit', stylers: [{ visibility: 'off' }] },
			{ featureType: 'water', elementType: 'geometry', stylers: [{ color: water }] },
			{ featureType: 'water', elementType: 'labels', stylers: [{ visibility: 'off' }] }
		];
	},

	// Hexagon marker, in brand colors
	getIcon: function (isHome) {
		var fill = isHome ? '#1f2329' : '#fc7e3f',
			svg =
				'<svg xmlns="http://www.w3.org/2000/svg" width="28" height="32" viewBox="0 0 28 32">' +
					'<path d="M14 1.5 26.5 8.75v14.5L14 30.5 1.5 23.25V8.75z" fill="' + fill + '" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>' +
					(isHome ? '<path d="M9 16.5 14 12l5 4.5V21h-3.2v-3h-3.6v3H9z" fill="#fc7e3f"/>' : '') +
				'</svg>',
			size = isHome ? 26 : 18;

		return {
			url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg),
			scaledSize: new google.maps.Size(size, size * 32 / 28),
			anchor: new google.maps.Point(size / 2, size * 16 / 28)
		};
	},

	load: function (node) {
		var places = JSON.parse(node.getAttribute('data-places') || '[]'),
			center = JSON.parse(node.getAttribute('data-center') || '[25, 5]'),
			infoWindow = new google.maps.InfoWindow(),
			self = this;

		this.node = node;
		this.map = new google.maps.Map(node, {
			center: { lat: center[0], lng: center[1] },
			zoom: parseInt(node.getAttribute('data-zoom') || '2', 10),
			minZoom: 2,
			scrollwheel: false,
			mapTypeControl: false,
			streetViewControl: false,
			fullscreenControl: true,
			backgroundColor: this.getScheme() === 'dark' ? '#11161a' : '#f3e6dc',
			styles: this.getStyles(this.getScheme())
		});

		places.forEach(function (place) {
			var marker = new google.maps.Marker({
				map: self.map,
				position: { lat: place.lat, lng: place.lng },
				icon: self.getIcon(!!place.home),
				title: place.home ? 'Home' : place.name + ', ' + place.country,
				zIndex: place.home ? 1000 : 1
			});

			marker.addListener('click', function () {
				var content = document.createElement('div');
				content.className = 'map-info';
				content.textContent = place.home ? 'Home' : place.name + ', ' + place.country;
				// Put the name in the header, on the same line as the close button
				infoWindow.setHeaderContent(content);
				infoWindow.setContent('');
				infoWindow.open({ map: self.map, anchor: marker });
			});
		});

		// Follow theme changes, both from the toggle & from the OS
		document.addEventListener('themechange', function () {
			self.map.setOptions({ styles: self.getStyles(self.getScheme()) });
		});
	}
};

function initMap() {
	var node = document.getElementById('map');
	if (node) {
		placesMap.load(node);
	}
}
