/* Keep unassigned subscription codes in the existing generation panel.
   Undo: remove the single gate44-code-location.js script tag. */
(function () {
  'use strict';
  if (document.getElementById('g44CodeLocation')) return;
  var style = document.createElement('style');
  style.id = 'g44CodeLocation';
  style.textContent = [
    '#lockCard #lockNewBox .lkNew b{display:block}',
    // Default to the existing behavior on browsers that cannot select by row contents.
    '@supports selector(:has(*)){',
    '#g16sheet.g16on>#lockCard #lockList:has(>.lkIt .lkTag.free){display:block!important;max-height:none;overflow:visible}',
    '#g16sheet.g16on>#lockCard #lockList>.lkIt:not(:has(.lkTag.free)){display:none!important}',
    '#g16sheet.g16on>#g18subs>.g18row:has(>.g18top>.g18tag.free):not(:has(>.g18meta>b)){display:none!important}',
    '}'
  ].join('\n');
  document.head.appendChild(style);
})();
