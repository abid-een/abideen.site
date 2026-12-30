/** True when the visitor's system asks for less motion and they haven't pressed "Play animations" here. */
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches && document.documentElement.dataset.motion !== "on";

/** False in browsers that got the plain page. */
export const scripted = () => document.documentElement.classList.contains("js");

/**
 * Runs before the page shows. Without the "js" class the page is a plain, readable one, so browsers
 * too old for the scripts never see the parts that wait for them. If the scripts don't start, it goes back to that.
 */
export const setup = `(function(d,w){
try{if(localStorage.getItem("motion")==="on")d.setAttribute("data-motion","on")}catch(e){}
try{new Function("var a={};return a?.b??1");if(!w.CSS||!CSS.supports("position","sticky")||!w.IntersectionObserver||!w.Promise.allSettled)return}catch(e){return}
if(!Object.hasOwn)Object.hasOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};
[Array,String].forEach(function(K){if(!K.prototype.at)Object.defineProperty(K.prototype,"at",{value:function(i){i=Math.trunc(i)||0;return this[i<0?this.length+i:i]},configurable:true,writable:true})});
d.className+=" js";
w.addEventListener("load",function(){setTimeout(function(){if(!d.hasAttribute("data-run"))d.className=d.className.replace(" js","")},9000)});
})(document.documentElement,window)`;
