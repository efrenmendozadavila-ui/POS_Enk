/* Persistencia en localStorage y datos de ejemplo */
(function () {
  const KEY = 'posRefacciones.v1';

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const ejemplo = () => {
    const p = (sku, codigoBarras, nombre, categoria, marca, compatibilidad, ubicacion, costo, precio, stock, stockMin) =>
      ({ id: uid(), sku, codigoBarras, nombre, categoria, marca, compatibilidad, ubicacion, costo, precio, stock, stockMin });
    return [
      p('BAL-001', '7501001000011', 'Balatas delanteras cerámicas', 'Frenos', 'Brembo', 'Nissan Tsuru 1992-2017, Sentra 2000-2006', 'A-01', 320, 549, 12, 4),
      p('BAL-002', '7501001000028', 'Balatas traseras orgánicas', 'Frenos', 'Wagner', 'VW Jetta A4 1999-2015, Golf A4', 'A-02', 260, 449, 8, 4),
      p('DIS-001', '7501001000035', 'Disco de freno ventilado', 'Frenos', 'Bosch', 'Chevrolet Aveo 2008-2017', 'A-03', 410, 699, 6, 2),
      p('FIL-ACE-01', '7501001000042', 'Filtro de aceite', 'Filtros', 'Fram', 'Nissan Tsuru, Sentra, Tiida', 'B-01', 55, 99, 40, 10),
      p('FIL-AIR-01', '7501001000059', 'Filtro de aire de motor', 'Filtros', 'Gonher', 'VW Jetta A4 2.0, Golf 2.0', 'B-02', 95, 179, 18, 6),
      p('FIL-GAS-01', '7501001000066', 'Filtro de gasolina', 'Filtros', 'Interfil', 'Universal inyección', 'B-03', 70, 129, 3, 5),
      p('BUJ-001', '7501001000073', 'Bujía iridio (pieza)', 'Encendido', 'NGK', 'Honda Civic 2006-2015, CR-V', 'C-01', 120, 219, 32, 8),
      p('BUJ-002', '7501001000080', 'Bujía platino (pieza)', 'Encendido', 'Champion', 'Chevrolet Chevy 1994-2012', 'C-02', 48, 89, 50, 12),
      p('BAT-001', '7501001000097', 'Acumulador 42-600', 'Eléctrico', 'LTH', 'Universal compactos', 'D-01', 1450, 2199, 5, 2),
      p('FOC-H4', '7501001000103', 'Foco halógeno H4 12V 60/55W', 'Eléctrico', 'Philips', 'Universal H4', 'D-02', 65, 129, 24, 6),
      p('ACE-5W30', '7501001000110', 'Aceite sintético 5W-30 (1 L)', 'Lubricantes', 'Mobil', 'Universal gasolina', 'E-01', 115, 189, 60, 15),
      p('ANT-001', '7501001000127', 'Anticongelante 50/50 (galón)', 'Lubricantes', 'Prestone', 'Universal', 'E-02', 160, 259, 14, 5),
      p('AMO-001', '7501001000134', 'Amortiguador delantero gas', 'Suspensión', 'Monroe', 'Nissan Versa 2012-2019', 'F-01', 780, 1249, 4, 2),
      p('TAP-001', '7501001000141', 'Juego de tapetes de hule (4 pzs)', 'Accesorios', 'Genérica', 'Universal', 'G-01', 210, 399, 10, 3),
      p('FUN-001', '7501001000158', 'Funda para volante piel sintética', 'Accesorios', 'Genérica', 'Universal 37-39 cm', 'G-02', 85, 179, 15, 4),
      p('LIM-001', '7501001000165', 'Plumas limpiaparabrisas 22"', 'Accesorios', 'Bosch', 'Universal gancho J', 'G-03', 110, 199, 2, 4),
      p('CAR-USB', '7501001000172', 'Cargador USB doble para encendedor', 'Accesorios', 'Steren', 'Universal 12V', 'G-04', 60, 149, 20, 5),
      p('AROM-01', '7501001000189', 'Aromatizante para rejilla', 'Accesorios', 'Little Trees', 'Universal', 'G-05', 25, 59, 45, 10),
    ];
  };

  const vacio = () => ({
    config: {
      negocio: 'Refaccionaria Enk',
      direccion: '',
      telefono: '',
      rfc: '',
      iva: 16,
      preciosConIva: true,
      mensaje: '¡Gracias por su compra! Cambios con ticket dentro de 30 días.',
    },
    productos: ejemplo(),
    clientes: [],
    ventas: [],
    siguienteFolio: 1,
  });

  // En la app de escritorio (Electron) los datos van a un archivo JSON en la PC;
  // en un navegador normal se usa localStorage.
  const api = window.posAPI;

  function cargar() {
    try {
      const raw = api ? api.cargar() : localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        const base = vacio();
        return { ...base, ...d, config: { ...base.config, ...(d.config || {}) } };
      }
    } catch (e) { console.warn('No se pudieron cargar los datos', e); }
    return vacio();
  }

  const Store = {
    data: cargar(),
    uid,
    guardar() {
      const json = JSON.stringify(this.data);
      try {
        if (api) api.guardar(json);
        else localStorage.setItem(KEY, json);
      } catch (e) { alert('No se pudo guardar: ' + e.message); }
    },
    rutaDatos() { return api ? api.rutaDatos() : 'Almacenamiento del navegador'; },
    reemplazar(d) { this.data = { ...vacio(), ...d }; this.guardar(); },
    reiniciar() { this.data = { ...vacio(), productos: [] }; this.guardar(); },
  };

  window.Store = Store;
})();
