/** Google Maps colors for dark mode, in the site's dark palette. */
const darkMapStyles: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#262a36' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1b1e27' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#9a9fae' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#3b4152' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#b7a4ff' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#22363a' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#3a4050' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#20232c' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3b3560' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#2c3140' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#16293a' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#3ad6f2' }] },
];

export default darkMapStyles;
