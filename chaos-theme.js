(function(){
  function apply(){
    if(!window.Arcade||!Arcade.load)return;
    var p=Arcade.load(),skin=p&&p.eq&&p.eq.theme||'default';
    if(skin==='winter'&&!Arcade.isWinterfestActive())skin='default';
    document.documentElement.setAttribute('data-skin',skin);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply);else apply();
  window.addEventListener('pageshow',apply);
  window.addEventListener('chaos-profile-saved',apply);
})();
