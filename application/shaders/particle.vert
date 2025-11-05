uniform float time;
attribute vec3 offset;
attribute float speed;
attribute float phase;
varying vec3 vColor;

void main() {
  vec3 pos = position * 0.8 + offset;

  float t = time * speed + phase;
  pos.x += sin(t * 2.5) * 12.0;
  pos.y += cos(t * 2.2) * 10.0;
  pos.z += sin(t * 2.8) * 14.0;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float pulse = sin(t * 4.0) * 0.5 + 0.5;
  gl_PointSize = (pulse * 0.8 + 1.0) * 280.0 / -mvPosition.z;

  vColor = vec3(pulse * 0.7 + 0.3, 0.8 - pulse * 0.4, pulse);
}