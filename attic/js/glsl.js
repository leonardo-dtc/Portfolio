// Shader parts
export const NOISE = /* glsl */`
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.13+7.1)*.28+vn(p*4.37+3.3)*.17;}`;

export const QUAD = /* glsl */`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

// palette numbers to light, with a little of the last picture left glowing
export const RESOLVE = /* glsl */`
uniform sampler2D tIdx,tPrev;uniform vec3 pal[32];uniform float decay;varying vec2 vUv;
void main(){int i=int(texture2D(tIdx,vec2(vUv.x,1.-vUv.y)).r*255.+.5);vec3 c=pal[clamp(i,0,31)],p=texture2D(tPrev,vUv).rgb;gl_FragColor=vec4(max(c,p*decay-.012),1.);}`;

export const TUBE_V = /* glsl */`
varying vec2 vUv;varying vec3 vN,vV,vW;
void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`;

export const TUBE_F = /* glsl */`
uniform sampler2D tPic;uniform float on,time,hit,seed,gain,lamp,near;uniform vec3 lampAt;varying vec2 vUv;varying vec3 vN,vV,vW;
${NOISE}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 pic(vec2 u,float ppl){ // crisp pixels up close, plain mips far away
  vec2 r=vec2(320.,240.),p=u*r-.5,i=floor(p),f=p-i,w=clamp(fwidth(u*r),.0001,1.);f=clamp((f-.5)/w+.5,0.,1.);
  vec3 near=lin(textureLod(tPic,(i+f+.5)/r,0.).rgb),far=lin(texture2D(tPic,u,-.35).rgb);return mix(far,near,smoothstep(.95,1.5,ppl));}
void main(){
  vec2 p=vUv*2.-1.,q=p*(1.+vec2(.026,.036)*p.yx*p.yx)*1.07;
  float roll=0.;if(hit>.001){float n=vn(vec2(q.y*9.,time*21.))-.5;q.x+=n*hit*.32+sin(q.y*3.+time*30.)*hit*.05;roll=hit*hit*.9;q.y=mod(q.y+roll+1.,2.)-1.;}
  float open=smoothstep(0.,.55,on),wide=smoothstep(0.,.22,on);vec2 z=vec2(q.x/max(.02,wide),q.y/max(.006,open*open));
  vec2 u=z*.5/(1.+.07*near)+.5;float ppl=1./max(1e-4,fwidth(q.y)*120.);
  vec2 d=abs(z)-vec2(1.-.03,1.-.04);float edge=length(max(d,0.))+min(max(d.x,d.y),0.)-.035;float in_=1.-smoothstep(-.012,.012,edge);
  vec3 c=pic(u,ppl);float lum=dot(c,vec3(.3,.6,.1));
  // the scan lines and the slots only show once there are pixels to show them with
  float s=smoothstep(1.9,3.6,ppl),y=fract(u.y*240.)-.5,beam=exp(-y*y*mix(9.,3.2,clamp(lum,0.,1.)));c*=mix(1.,beam*1.28,s*.75);
  float m=mod(floor(gl_FragCoord.x),3.);vec3 slot=vec3(m<.5?1.22:.9,m>.5&&m<1.5?1.22:.9,m>1.5?1.22:.9);c*=mix(vec3(1.),slot,s*.55);
  vec3 glow=lin(textureLod(tPic,u,2.2).rgb)*.14+lin(textureLod(tPic,u,3.7).rgb)*.11+lin(textureLod(tPic,u,5.2).rgb)*.09;
  c=(c*(1.12-.3*smoothstep(.45,.95,lum))+glow*(1.-.72*smoothstep(.2,.8,lum)))*in_;c+=lin(textureLod(tPic,clamp(u,.02,.98),4.6).rgb)*.1*(1.-in_);
  float bar=.5+.5*sin(q.y*2.2-time*1.7+seed);c*=.965+.05*bar;c*=1.-.28*pow(length(p*vec2(.72,.74)),4.);
  c*=smoothstep(0.,.05,on)*(1.+2.6*(1.-open)*step(on,.99))*gain;c+=hit*.05*vn(gl_FragCoord.xy*.7+time*90.);
  // glass: dark, slightly green, with a four-pane window and the lamp in it
  vec3 R=reflect(-vV,vN);float fr=.035+.6*pow(1.-max(dot(vN,vV),0.),4.);vec2 g=R.xy/max(.15,R.z)-vec2(-.4,.32);g=vec2(g.x+g.y*.12,g.y);
  vec2 a=smoothstep(vec2(.2,.17),vec2(.09,.08),abs(g));float win=a.x*a.y*(1.-.75*max(smoothstep(.028,.0,abs(g.x)),smoothstep(.028,.0,abs(g.y-.01))));
  vec3 L=normalize(lampAt-vW);float sp=pow(max(dot(R,L),0.),190.)*7.+pow(max(dot(R,L),0.),22.)*.035;
  vec3 room=vec3(.0042,.0052,.0056)*(1.-.4*length(p*.7))+vec3(.55,.68,.95)*win*.075+vec3(1.,.62,.3)*sp*lamp*.5+fr*vec3(.03,.035,.05)+lamp*vec3(.006,.004,.0025);
  gl_FragColor=vec4(c+room,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(h21(gl_FragCoord.xy+fract(time))-.5)/255.;
}`;

// each screen's colour, splashed softly on a small map of the wall
export const SPLASH_V = /* glsl */`varying vec2 vP;uniform vec4 at,room;void main(){vP=position.xy;vec2 w=at.xy+position.xy*at.zw;gl_Position=vec4(((w-room.xy)*room.zw)*2.-1.,0.,1.);}`;
export const SPLASH_F = /* glsl */`uniform sampler2D tPic;uniform float on,amp;varying vec2 vP;void main(){float r=dot(vP,vP);float k=(exp(-r*8.5)*.78+exp(-r*2.6)*.3*(1.-r))*step(r,1.)*amp;if(k<=0.)discard;vec2 u=clamp(vP*.8+.5,.05,.95);vec3 a=pow(textureLod(tPic,u,5.3).rgb,vec3(2.2)),b=pow(textureLod(tPic,vec2(.5),7.5).rgb,vec3(2.2));gl_FragColor=vec4((a*.6+b*.6)*k*on,1.);}`;

export const PATCH_V = [`#include <common>`, `#include <common>
attribute float kind;attribute vec2 loc;attribute vec2 luv;varying float vK;varying vec2 vLoc,vLuv;varying vec3 vW,vWN;
#ifdef PROP
attribute vec4 aCell;
#endif
#ifdef KEYS
attribute vec4 aT;attribute float aW;varying vec4 vT;varying vec3 vKP;
#endif`, `#include <begin_vertex>`, `#include <begin_vertex>
#ifdef KEYS
transformed.x+=sign(position.x)*aW;vT=aT;vKP=transformed;
#endif
vK=kind;vLoc=loc;vLuv=luv;vec4 wp_=vec4(transformed,1.);vec3 wn_=normal;
#ifdef KEYS
#endif
#ifdef USE_INSTANCING
wp_=instanceMatrix*wp_;wn_=mat3(instanceMatrix)*wn_;
#endif
vW=(modelMatrix*wp_).xyz;vWN=normalize(mat3(modelMatrix)*wn_);`, `#include <uv_vertex>`, `#include <uv_vertex>
#ifdef PROP
vMapUv=vMapUv*aCell.zw+aCell.xy;
#endif`];

export const PATCH_F = {
  common: /* glsl */`#include <common>
uniform sampler2D tPic,tRoom,tLabel;uniform vec4 room;uniform float on,own,glowK,time;
#ifdef KEYS
uniform float keyS;varying vec4 vT;varying vec3 vKP;
#endif
varying float vK;varying vec2 vLoc,vLuv;varying vec3 vW,vWN;
${NOISE}
vec3 wall(vec2 p,float l){return textureLod(tRoom,(p-room.xy)*room.zw,l).rgb;}
float isK(float k){return 1.-step(.4,abs(vK-k));}
vec3 timber(vec2 g,vec3 c,float w){float id=floor(g.y/w),e=abs(fract(g.y/w)-.5)*2.;vec2 q=vec2(g.x*.9+h21(vec2(id,3.))*40.,g.y);float r=fbm(vec2(q.x*1.1,q.y*24.+fbm(q*vec2(1.4,3.))*5.)),f=vn(vec2(q.x*7.,q.y*160.));return c*(.62+.62*r)*(.88+.2*f)*(.78+.4*h21(vec2(id,9.)))*(1.-.75*smoothstep(1.-.02/w,1.,e));}`,
  color: /* glsl */`#include <color_fragment>
#ifdef KEYS
{vec2 k=vec2(vKP.x,(-vKP.z+.003)*.8)/keyS*.5+.5;float m=texture2D(tLabel,vT.xy+clamp(k,0.,1.)*vT.zw,-.8).r;vec2 e=step(abs(k-.5),vec2(.5));m*=e.x*e.y;float L=dot(diffuseColor.rgb,vec3(.3,.6,.1));
diffuseColor.rgb*=(.93+.1*vn(vKP.xz*300.))*mix(.2,1.,smoothstep(-.004,.05,vKP.y));diffuseColor.rgb=mix(diffuseColor.rgb,L>.3?vec3(.035,.03,.026):vec3(.86,.8,.67),m*.94);}
#else
if(vK>4.5&&vK<5.5)diffuseColor.rgb=timber(vec2(vW.x,vW.y*1.+vW.z+20.),diffuseColor.rgb,.9);
else if(vK>6.5&&vK<7.5)diffuseColor.rgb=timber(vec2(vW.y,vW.x+vW.z*.2+20.),diffuseColor.rgb,.31);
else if(vK>7.5&&vK<8.5)diffuseColor.rgb=timber(vec2(vW.z,vW.x+20.),diffuseColor.rgb,.36);
else if(vK<.5){float n=fbm(vW.xy*3.+vW.z*2.),g=vn(vW.xy*240.+vW.z*170.);diffuseColor.rgb*=.86+.2*n;diffuseColor.rgb*=.95+.1*g;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.31,.27),smoothstep(.55,1.,vWN.y)*(.25+.5*fbm(vW.xz*6.)));}
#endif
diffuseColor.rgb*=mix(.42,1.,smoothstep(-1.15,.0,vW.z));`,
  rough: /* glsl */`#include <roughnessmap_fragment>
if(vK>.5&&vK<1.5)roughnessFactor=.34;if(vK>7.5&&vK<8.5)roughnessFactor=.42;else if(vK>8.5)roughnessFactor=.6;else if(vK>4.5)roughnessFactor=.8;`,
  glow: /* glsl */`#include <emissivemap_fragment>
{float f=smoothstep(-.75,.06,vW.z);vec3 N=normalize(vWN);
vec2 at=vW.xy+N.xy*(.22+max(0.,vW.z)*.5);vec3 g=wall(at,.6)*.65+wall(at+N.xy*.3,2.6)*.5;
float face=clamp(.34-.45*N.z+.75*length(N.xy),.12,1.1);
totalEmissiveRadiance+=diffuseColor.rgb*g*f*face*glowK;
if(vK>.5&&vK<1.5&&own>.5){vec2 o=max(abs(vLoc)-.5,0.)*sign(vLoc);float l=length(o*vec2(1.33,1.));vec2 m=clamp(vLoc,-.5,.5)-o*2.2;vec3 c=pow(textureLod(tPic,m+.5,2.3+l*26.).rgb,vec3(2.2));totalEmissiveRadiance+=c*on*(1.25*exp(-l*8.)+.08)*(.86+.18*vn(vLoc*vec2(460.,345.)));}
if(vK>5.5&&vK<6.5)totalEmissiveRadiance+=diffuseColor.rgb*2.6*step(.02,on);
if(vK>7.5&&vK<8.5){vec3 V=normalize(cameraPosition-vW),n=normalize(vec3((fbm(vW.xz*vec2(14.,1.5))-.5)*.09,1.,(vn(vW.xz*vec2(5.,1.))-.5)*.05)),R=reflect(-V,n);if(R.z<-.02){float t=(0.-vW.z)/R.z;if(t>0.){vec3 h=vW+R*t;float fr=.06+.7*pow(1.-max(dot(V,n),0.),4.);totalEmissiveRadiance+=wall(h.xy,.6+t*.5)*fr*3.4;}}}
}`,
};

export const DUST_V = /* glsl */`
uniform float time,px,puff;uniform vec3 box;uniform sampler2D tRoom;uniform vec4 room;attribute vec4 s;varying vec3 vC;varying float vS;
void main(){vec3 p=position;p.x+=sin(time*.13*s.x+s.y*6.)*.35+time*.012*s.z;p.y+=-time*.018*(.4+s.x)+cos(time*.17*s.z+s.x*6.)*.22;p.z+=sin(time*.11+s.y*9.)*.3;p+=normalize(vec3(s.xz-.5,.4))*puff*(.5+s.y);p=mod(p+box,box*2.)-box;p.z+=1.9;
vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float z=-v.z;vS=clamp(px*(.004+.012*s.w*s.w*s.w)/z,1.1,9.);gl_PointSize=vS;
float beam=smoothstep(.95,.1,abs((p.y-.4)+(p.x+1.2)*.42)-.25);vec3 g=textureLod(tRoom,(p.xy-room.xy)*room.zw,2.).rgb*exp(-p.z*.55);
vC=(vec3(.5,.62,.9)*(.05+.5*beam)+g*2.2)*(.35+.65*s.w)*smoothstep(.6,1.6,z)*min(1.,vS*.5)*(1.+puff*2.);}`;
export const DUST_F = /* glsl */`varying vec3 vC;varying float vS;void main(){vec2 p=gl_PointCoord-.5;float a=smoothstep(.5,.0,length(p));gl_FragColor=vec4(vC*a*a*.6,1.);
#include <colorspace_fragment>
}`;
export const HAZE_F = /* glsl */`uniform sampler2D tRoom;uniform vec4 room;uniform float k,time,beam;varying vec3 vW;${NOISE}
void main(){vec2 u=(vW.xy-room.xy)*room.zw;vec3 c=textureLod(tRoom,u,1.8).rgb*.55+textureLod(tRoom,u,3.2).rgb*.6;vec2 p=vW.xy;float a=(p.y-.5)+(p.x+1.6)*.5,b=p.x*.89-p.y*.45;float sh=smoothstep(1.25,.1,abs(a))*(.62+.38*smoothstep(.12,.3,abs(fract(a*1.15+.5)-.5)));sh*=smoothstep(2.6,-3.4,b)*(.7+.5*fbm(vec2(b*.7-time*.02,a*2.4+time*.012)));gl_FragColor=vec4(c*k+vec3(.42,.56,1.)*sh*.017*beam,1.);
#include <colorspace_fragment>
gl_FragColor.rgb+=(h21(gl_FragCoord.xy)-.5)/200.;}`;
export const PLAIN_V = /* glsl */`varying vec3 vW;varying vec2 vUv;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
