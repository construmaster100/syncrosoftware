/*
 * perfil.js: usuario de la aplicación (administrador y usuario a la vez).
 * Se guarda en este navegador. Uso: Perfil.leer(), Perfil.guardar(perfil).
 */
window.Perfil = (function () {
  const CLAVE = 'torneo.perfil';
  const base = () => ({
    usuario: 'admin',
    nombre: 'Administrador',
    roles: ['admin', 'usuario'],
    heraldica: 'indio-a-caballo',
    creado: new Date().toISOString()
  });
  return {
    leer() {
      let p = null;
      try { p = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { /* sin almacenamiento */ }
      if (!p || !p.usuario) { p = base(); this.guardar(p); }
      return p;
    },
    guardar(p) {
      try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch (e) { /* sin almacenamiento */ }
    }
  };
})();
