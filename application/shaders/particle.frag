uniform sampler2D pointTexture;
varying vec3 vColor;

void main() {
  vec4 tex = texture2D(pointTexture, gl_PointCoord);
  vec3 col = vColor * tex.rgb;
  float n = fract(sin(dot(gl_PointCoord, vec2(12.9898, 78.233))) * 43758.5453);
  col += n * 0.08;
  gl_FragColor = vec4(col, tex.a * 0.85);
}