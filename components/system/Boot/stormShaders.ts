// 相机朝向 +Z。海面、船和浮标共用同一组相位和透视投影。
export const oceanVertex = `
precision highp float;
attribute vec3 point, tint;
uniform vec4 wave[8];
uniform vec4 lens;
uniform vec4 body;
uniform float pass, eye;
varying vec3 pos, data;
varying float foam;
void main() {
  vec2 p = point.xy;
  vec2 tilt = vec2(cos(lens.z), sin(lens.z));
  vec2 roll = vec2(cos(lens.w), sin(lens.w));
  foam = 0.;
  data = tint;
  if(pass < .5 || pass > 2.5) {
    gl_Position = vec4(p, .999, 1.);
    pos = vec3(p * vec2(lens.x, 1.) * lens.y, 1.);
    pos.xy = mat2(roll.x,roll.y,-roll.y,roll.x) * pos.xy;
    pos.yz = mat2(tilt.x,-tilt.y,tilt.y,tilt.x) * pos.yz;
    return;
  }
  if(pass < 1.5) {
    float z = .095 * exp(p.y * 7.57);
    vec2 q = vec2(p.x * (z + .28) * max(.44, lens.y*lens.x), z);
    vec2 slope = vec2(0.);
    float height = 0.;
    for(int i=0;i<8;i++) {
      vec4 w = wave[i];
      float a = dot(q,w.xy) + w.w;
      float weight = w.z / (1. + dot(w.xy,w.xy)*z*z*.000022);
      float s = sin(a);
      height += weight * (s + .24*s*s);
      slope += (weight * cos(a) * (1.+.48*s)) * w.xy;
      foam += weight * length(w.xy) * s;
    }
    pos = vec3(q.x, height, z);
    data = vec3(-slope.x, 1., -slope.y);
  } else {
    pos = point;
    pos.xy = mat2(cos(body.w),sin(body.w),-sin(body.w),cos(body.w)) * point.xy;
    pos += body.xyz;
  }
  vec3 v = pos - vec3(0.,eye,0.);
  v.yz = mat2(tilt.x,tilt.y,-tilt.y,tilt.x) * v.yz;
  v.xy = mat2(roll.x,-roll.y,roll.y,roll.x) * v.xy;
  gl_Position = vec4(v.xy / (vec2(lens.x,1.)*lens.y), v.z*1.0002-.044, v.z);
}`;

// 同一张本地生成的噪声纹理控制云团、浪尖、雨丝和水下的光。
export const oceanFragment = `
precision highp float;
uniform sampler2D grain, scene;
uniform float pass, eye, clockTime, dive, rise, wet;
uniform vec4 storm, lamp;
uniform vec3 ship;
uniform vec2 pixels;
varying vec3 pos, data;
varying float foam;

const vec3 mist = vec3(.54,.669,.811);
const vec3 blue = vec3(.59,.78,1.);
const vec3 gold = vec3(1.,.594,.228);
float sat(float a) { return clamp(a,0.,1.); }
float noise(vec2 p) { return texture2D(grain,p/256.).r; }
vec2 ripple(vec2 p) { return texture2D(grain,p/256.).gb-.5; }
vec3 scatter(vec2 cell) {
  vec3 r=fract(cell.xyx*vec3(.1031,.103,.0973));
  r+=dot(r,r.yxz+33.33);
  return fract((r.xxy+r.yzz)*r.zyx);
}
float clouds(vec2 p) {
  mat2 warp=mat2(1.71,1.04,-1.04,1.71);
  float f = 0.;
  float gain = .53;
  for (int i=0;i<5;i++) {
    f += gain*noise(p);
    p = warp*p+vec2(.06*clockTime,7.);
    gain *= .51;
  }
  return f;
}
float bolt(vec2 p, float seed) {
  float line = (noise(vec2(p.y*8.,seed))-.5)*.064
      + (noise(vec2(p.y*33.,seed+43.))-.5)*.031
      + (noise(vec2(p.y*128.,seed))-.5)*.014
      + (noise(vec2(p.y*434.,seed+35.))-.5)*.005;
  float d=abs(p.x-line);
  return .93*exp(-d*990.)+.38*exp(-d*168.)+.11*exp(-d*36.);
}
vec3 sky(vec3 r) {
  float h=max(.0,r.y);
  float t=clockTime;
  float x=r.x/max(.35,r.z);
  vec2 q=vec2(r.x,r.z)/(h+.11);
  vec2 flow=vec2(t*.22,t*.034);
  float wash=clouds(q*.65+vec2(10.,t*.048));
  float cloud=clouds(q*1.84+flow*.7+wash*2.1);
  float light=exp(-1.45*abs(x+.06)-2.3*abs(h-.136));
  float front=smoothstep(.016,.58,h+.21*(wash-.5));
  vec3 color=mix(mist,vec3(.091,.178,.301),front);
  color+=vec3(.275,.227,.166)*light;
  color+=blue*((wash-.5)*.34+(cloud-.5)*.39)*(.33+front);
  float slot=x-.37*h+.047*t;
  float rain=noise(vec2(slot*12.,h*1.8))*.71+
             noise(vec2(slot*56.+t*.42,h*4.))*.29;
  color+=blue*(rain-.5)*.084*(1.-front*.85);
  color=mix(color,mist+light*.146,exp(-13.*h)*.91);
  if(storm.x>.001) {
    vec2 p=vec2(x-storm.y,h);
    float flash=exp(-length(p-vec2(0.,.34))*3.6);
    color+=storm.x*vec3(.65,.72,1.)*flash*(.23+cloud*.69);
    p.x+=.11*p.y;
    float strike=bolt(p,storm.z);
    p.x+=.38*(p.y-.21);
    strike+=.55*bolt(p,storm.z+22.)*smoothstep(.05,.19,h)*(1.-smoothstep(.19,.23,h));
    color+=vec3(.84,.93,1.) * storm.x * strike * smoothstep(.0,.046,h)*(1.-smoothstep(.26,.49,h));
  }
  float stars=smoothstep(.14,.86,r.y)*smoothstep(.03,.68,rise);
  color=mix(color,vec3(.004,.01,.03),stars);
  return color;
}
float pathLight(vec3 source, vec3 mirror) {
  vec3 light=source-pos;
  vec3 d=normalize(light)-mirror;
  float side=dot(d.xz,d.xz);
  float error=side+.32*d.y*d.y;
  float spec=1./(1.+error*350.);
  return (spec*spec*3.7+spec*.47)/(1.+.0028*dot(light,light));
}
vec3 water(vec3 ray) {
  float z=pos.z,t=clockTime;
  vec2 p=pos.xz;
  vec2 q=p+pos.y*vec2(.17,.31);
  vec3 swell=texture2D(grain,q*.127+vec2(-.044,.129)*t).gba-.5;
  vec3 small=texture2D(grain,q*.278+vec2(.053,.183)*t+swell.z*.024).gba-.5;
  vec3 detail=texture2D(grain,q*.68+vec2(-.11,.28)*t+small.z*.031).gba-.5;
  vec2 wind=texture2D(grain,q*1.85+vec2(.18,.31)*t+detail.z*.067).gb-.5;
  vec2 fine=swell.xy*.53+small.xy*.366+detail.xy*.255+wind*.159;
  vec3 n=normalize(data+vec3(fine.x,0.,fine.y)*(.94+foam*.4));
  vec3 reflected=reflect(ray,n);
  float facing=sat(-dot(ray,n));
  float fresnel=.034+.92*pow(1.-facing,3.3);
  float crest=smoothstep(-.65,.99,pos.y+.57*foam+.16*swell.z);
  float back=pow(sat(dot(reflected,normalize(vec3(-.06,.23,1.)))),14.);
  float above=smoothstep(.016,.167,reflected.y-.06*foam);
  vec3 color=vec3(.004,.014,.042)+vec3(.018,.092,.146)*crest*sat(.8+n.z);
  vec3 light=mix(vec3(.085,.178,.33),vec3(.52,.711,.989),above);
  light=mix(light,vec3(.061,.15,.291),smoothstep(.18,.93,reflected.y));
  light+=vec3(.46,.51,.62)*back*above;
  light+=storm.x*blue*(.22+pow(sat(dot(reflected,normalize(vec3(storm.y,.22,1.)))),30.));
  color+=light*fresnel*(.56+.55*crest);
  color+=gold*pathLight(lamp.xyz,reflected)*lamp.w;
  color+=gold*pathLight(ship,reflected)*.68;
  vec2 f=p*vec2(6.,11.)+vec2(-.38,t*4.6)+swell.z*2.6+small.z*1.5;
  float lace=noise(f)*.46+noise(f*3.)*.33+noise(f*8.)*.21;
  float cap=foam*.82+pos.y*.16+swell.z*.21+small.z*.18;
  float froth=smoothstep(.55,.76,cap+.39*(lace-.45))*smoothstep(.28,.69,lace);
  float wake=exp(-abs(length(p-lamp.xz)-.68)*5.)+.81*exp(-abs(p.y-ship.z+.8)*2.-abs(p.x-ship.x)*.22);
  froth+=wake*smoothstep(.44,.72,lace);
  color=mix(color,vec3(.49,.65,.845)+storm.x*.19,sat(froth*.84));
  color=mix(color,mist,1.-exp(-.006*z));
  return color;
}
vec3 submerged(vec3 r) {
  float t=clockTime;
  vec2 q=r.xy/max(r.z,.36);
  q+=.075*ripple(q*6.+vec2(0.,t*.95));
  float fan=(q.x-.18)/max(.23,.91-r.y);
  float rays=clouds(vec2(fan*6.+q.y,t*.22));
  vec2 ceiling=vec2(q.x,1.)/max(.14,q.y+.22);
  float shimmer=clouds(ceiling*3.+vec2(1.,t*.9));
  float rippleLight=1.-smoothstep(.01,.18,abs(clouds(ceiling*7.+ripple(ceiling*5.)+t*.51)-.57));
  float light=pow(sat(r.y+.65),2.3)*exp(-abs(r.x-.18)*1.6);
  vec3 color=mix(vec3(.002,.009,.027),vec3(.006,.071,.148),sat(r.y+.69));
  color+=vec3(.065,.345,.54)*light*rays*(.24+shimmer);
  color+=vec3(.53,.88,1.)*light*pow(shimmer,3.)*(rippleLight+.35)*smoothstep(.14,.48,r.y);
  for(int i=0;i<3;i++){
    float layer=float(i);
    vec2 b=(r.xy+vec2(.018,-.31+layer*.085)*t)*(7.+layer*12.);
    b.x+=sin(b.y*.83+t*2.)*.11;
    vec3 offset=scatter(floor(b));
    vec2 delta=fract(b)-.5-(offset.xy-.5)*.68;
    float d=length(delta*vec2(1.,.84));
    float edge=abs(d-.018-offset.y*.056);
    color+=vec3(.36,.55,.76)*exp(-76.*edge)*step(.84,offset.z)*(.33+delta.y*4.3);
  }
  return color;
}
float streak(vec2 uv, float scale, float slope, float time) {
  vec2 coord=vec2(uv.x-uv.y*slope,uv.y)*vec2(79.,5.1)*scale;
  coord.y+=time+scatter(vec2(floor(coord.x),scale)).x;
  vec3 jitter=scatter(floor(coord));
  vec2 d=abs(fract(coord)-.5-(jitter.xy-.5)*vec2(.76,.32));
  float line=1.-smoothstep(.0,.095+scale*.032,d.x);
  return line*(1.-smoothstep(.0,.12+jitter.x*.21,d.y))*smoothstep(.5,1.,jitter.z);
}
vec3 droplets(vec2 uv,float scale,float t){
  vec2 cell=uv*scale;
  cell.y+=t*.65*scatter(vec2(floor(cell.x),scale)).z;
  vec3 shift=scatter(floor(cell));
  float life=fract(shift.z+t*.37);
  vec2 p=fract(cell)-.5-(shift.xy-.5)*.65;
  p.y*=.67+.29*shift.x;
  p.x+=.26*p.y*p.y;
  float d=length(p);
  float size=(.035+.068*shift.z)*(.5+.5*sin(3.14*life));
  float mask=(1.-smoothstep(.19,1.22,d/size))*smoothstep(.0,.05,life)*(1.-smoothstep(.66,1.,life));
  return vec3(-p/scale*3.5,1.)*mask*step(.74-.36*wet,shift.x);
}
vec3 lensColor(vec2 coord, float blur) {
  vec2 stepSize=vec2(blur)/pixels;
  vec3 mid=texture2D(scene,coord).rgb;
  vec3 nearTL=texture2D(scene,coord+stepSize).rgb;
  vec3 nearBR=texture2D(scene,coord-stepSize).rgb;
  stepSize.y*=-1.;
  vec3 nearTR=texture2D(scene,coord+stepSize).rgb;
  vec3 nearBL=texture2D(scene,coord-stepSize).rgb;
  float edge=length(nearTL-nearBR)+length(nearTR-nearBL);
  return mix(mid,(nearTL+nearBR+nearTR+nearBL)*.25,.34+.46*smoothstep(.08,.42,edge));
}
void main() {
  vec3 ray=normalize(pos);
  vec2 uv=(gl_FragCoord.xy-.5*pixels.xy)/pixels.y;
  if(pass>2.5) {
    float t=clockTime;
    float rain=streak(uv,.67,.34,t*5.68)*.24+streak(uv,1.27,.307,t*8.2)*.19+streak(uv,2.1,.276,t*10.13)*.105;
    float edge=smoothstep(.18,1.16,length(uv))*.31;
    float glare=length(ray-normalize(lamp.xyz-vec3(0.,eye,0.)));
    vec3 glow=gold*lamp.w*storm.w*(.51*exp(-glare*32.)+.94*exp(-glare*83.));
    float line=2.24*(dive-.5)-uv.y+.15*(noise(vec2(uv.x*6.+t,t*2.))-.5)+.039*(noise(vec2(uv.x*23.,t*4.))-.5);
    float cover=smoothstep(-.079,.105,line);
    float rim=exp(-26.*abs(line+.037));
    vec3 drop=droplets(uv,8.,t)+droplets(uv,19.,t*1.18)*.8;
    vec2 smear=ripple(uv*vec2(51.,36.)+vec2(t*3.,t*18.))*(wet*.039+.105*rim);
    vec2 delta=(drop.xy+smear+vec2(0.,-.034*rim))*(1.-rise);
    vec2 coord=gl_FragCoord.xy/pixels+delta*vec2(pixels.y/pixels.x,1.);
    vec3 color=lensColor(coord,.49+wet*1.8+drop.z*2.);
    color+=((blue-color)*rain+glow+(.28-color)*drop.z*.10+blue*rim*.34)*(1.-rise);
    if(cover>.001) color=mix(color,submerged(ray),cover);
    gl_FragColor=vec4(color*(1.-edge*(1.-rise)),1.);
    return;
  }
  vec3 c;
  if(pass<.5) c=sky(ray);
  else if(pass<1.5) c=water(normalize(pos-vec3(0.,eye,0.)));
  else {
    float metal=noise(pos.xy*vec2(12.,4.));
    c=data*(.73+.32*metal+.47*storm.x);
    if(pos.z<24.){
      c+=gold*.872*exp(-3.98*length(lamp.xyz-pos))*lamp.w;
      c=mix(c,mist,.045);
    } else {
      c+=gold*.27*exp(-1.02*length(ship-pos));
      c=mix(c,mist,1.-exp(-.016*pos.z));
    }
  }
  gl_FragColor=vec4(c,1.);
}`;
