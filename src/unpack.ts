import './unpack.css'

// The lid and box have independent solids so the inside stays visible
// during the short opening motion. One gesture opens the complete gift.
const faces = '<i class="front"></i><i class="right"></i><i class="back"></i><i class="left"></i>'
const bow = `
<svg class="silk" viewBox="-104 -65 208 98" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ribbon" x1=".25" x2=".53" y1=".1" y2=".94">
      <stop stop-color="#f23a43"/><stop offset=".12" stop-color="#cf001a"/>
      <stop offset=".32" stop-color="#8f0918"/><stop offset=".58" stop-color="#e21324"/>
      <stop offset=".7" stop-color="#ff5050"/><stop offset=".91" stop-color="#bd0612"/>
      <stop offset="1" stop-color="#720414"/>
    </linearGradient>
    <linearGradient id="fold" x1=".21" y1=".6" x2=".82" y2=".1">
      <stop stop-color="#af0211"/><stop offset=".5" stop-color="#700317"/><stop offset=".91" stop-color="#44000e"/>
    </linearGradient>
    <g id="loop" stroke="#ffd578" stroke-width="1">
      <path d="M10 -12C43 -4 76 -11 98 12L84 10L89 27Q50 0 5 5Z" fill="url(#ribbon)"/>
      <path d="M5 -14C47 -69 71 -68 81 -50C117 -5 80 19 4 0Z" fill="url(#ribbon)"/>
      <path d="M6 -3C45 -12 75 -41 89 -27C101 -11 76 18 6 -3Z" fill="url(#fold)"/>
      <path d="M4 -8Q39 -25 65 -42M2 -3Q31 -7 56 -4" stroke="#ff6c5b" fill="none" opacity=".7"/>
    </g>
  </defs>
  <use href="#loop"/>
  <use href="#loop" transform="scale(-1 1)"/>
  <rect x="-14" y="-22" width="28" height="33" rx="8" fill="url(#ribbon)" stroke="#ffd178" />
</svg>`

export const parcel = `<span class="unbox" aria-hidden="true">
  <span class="wrapping">
    <span class="carton">${faces}<i class="lining"></i></span>
    <span class="lid">${faces}<i class="top"></i>${bow}</span>
  </span>
</span>`
