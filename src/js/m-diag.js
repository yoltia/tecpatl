/* Evaluación diagnóstica antes y después: diez reactivos conceptuales con distractores basados en
   ideas previas frecuentes. Las respuestas se guardan en el navegador y se descargan como archivo;
   en la fase «Antes» no se muestran las respuestas correctas, para no contaminar la medición. */
(() => {
  const L = LAB,
    KEY = 'lab-diag',
    VER = 'diag-1.0';
  const Q = [
    {
      t: 'Bandas',
      q: 'El silicio es opaco a la luz visible pero casi transparente al infrarrojo de 1.5 µm. ¿Por qué?',
      o: [
        'Los fotones infrarrojos tienen energía menor que el gap y no pueden subir electrones a la banda de conducción',
        'El infrarrojo tiene más energía que la luz visible y por eso atraviesa el cristal sin detenerse',
        'Los átomos de silicio reflejan la luz visible y dejan pasar todo lo que no reflejan',
        'El infrarrojo no es luz, por eso no interactúa con el material'
      ],
      a: 0,
      e: 'Un fotón solo se absorbe creando un par electrón-hueco si su energía supera el gap (1.12 eV, unos 1.1 µm). A 1.5 µm la energía es de 0.83 eV: no alcanza.'
    },
    {
      t: 'Portadores',
      q: 'Al calentar una muestra de silicio puro de 300 K a 400 K, su conductividad…',
      o: [
        'aumenta mucho, porque se rompen más enlaces y crece el número de portadores',
        'disminuye, porque los electrones chocan más con la red',
        'no cambia, porque el número de electrones del material es fijo',
        'disminuye, porque los electrones se recombinan más rápido'
      ],
      a: 0,
      e: 'En un semiconductor intrínseco n_i crece exponencialmente con la temperatura; ese aumento domina sobre la ligera baja de la movilidad. En un metal sí dominaría la baja de movilidad.'
    },
    {
      t: 'Dopado',
      q: 'Una oblea de silicio dopada con fósforo (tipo n), sin conectar a nada, tiene carga eléctrica neta…',
      o: [
        'cero: cada electrón libre que aporta el fósforo deja atrás un ion positivo fijo',
        'negativa, porque tiene electrones de más',
        'positiva, porque el fósforo tiene un protón más que el silicio',
        'negativa solo cuando se calienta'
      ],
      a: 0,
      e: 'El dopante es un átomo neutro. Al ionizarse, el electrón queda libre y el ion P⁺ queda fijo en la red: la muestra completa sigue siendo neutra.'
    },
    {
      t: 'Portadores',
      q: '¿Qué es un hueco en un semiconductor?',
      o: [
        'La ausencia de un electrón en la banda de valencia, que se mueve y responde a los campos como una carga positiva',
        'Un protón que se desplaza por el cristal y transporta la carga positiva',
        'Un ion positivo del dopante que se mueve en la dirección del campo eléctrico',
        'Un espacio vacío en la red donde falta un átomo'
      ],
      a: 0,
      e: 'El hueco describe de forma compacta el movimiento colectivo de los electrones de valencia cuando falta uno. No es una partícula del núcleo ni una vacancia de la red.'
    },
    {
      t: 'Nivel de Fermi',
      q: 'Si a un silicio intrínseco se le agrega fósforo, el nivel de Fermi…',
      o: [
        'se acerca a la banda de conducción',
        'se acerca a la banda de valencia',
        'se queda a la mitad del gap, porque es una propiedad del material',
        'desaparece, porque ya no es intrínseco'
      ],
      a: 0,
      e: 'Con más electrones en la banda de conducción, la probabilidad de ocupación cerca de E_C aumenta, y eso equivale a que E_F suba hacia E_C: E_F − E_i = kT ln(N_D/n_i).'
    },
    {
      t: 'Unión PN',
      q: 'En una unión PN en equilibrio, sin batería, la corriente neta es cero porque…',
      o: [
        'la corriente de difusión y la de deriva existen y se cancelan exactamente',
        'los portadores dejan de moverse una vez formada la zona de agotamiento',
        'la zona de agotamiento es un aislante perfecto que nada puede cruzar',
        'todos los electrones del lado n ya se recombinaron'
      ],
      a: 0,
      e: 'Los portadores siguen moviéndose. El campo interno crea una deriva que compensa exactamente la difusión, para electrones y para huecos por separado.'
    },
    {
      t: 'Unión PN',
      q: 'Al polarizar en inversa una unión PN, la zona de agotamiento…',
      o: [
        'se ensancha, porque crece la caída de potencial que debe sostener',
        'se angosta, porque la batería empuja portadores hacia la unión',
        'no cambia, porque depende solo del dopado',
        'desaparece, y por eso casi no hay corriente'
      ],
      a: 0,
      e: 'El ancho crece como la raíz de (V_bi − V): con V negativo, la barrera aumenta y se descubre más carga fija a cada lado.'
    },
    {
      t: 'Luz',
      q: '¿Qué determina principalmente el color de la luz que emite un LED?',
      o: [
        'El gap del material semiconductor',
        'El voltaje que le aplica la fuente',
        'El color del plástico de la cápsula',
        'La corriente que circula por él'
      ],
      a: 0,
      e: 'Cada recombinación libera un fotón con energía cercana al gap. Por eso un LED rojo usa un material de gap menor que uno azul; la corriente cambia el brillo, no el color.'
    },
    {
      t: 'BJT',
      q: 'En un transistor BJT NPN, ¿por qué la base debe ser muy delgada?',
      o: [
        'Para que los electrones inyectados desde el emisor la crucen antes de recombinarse y lleguen al colector',
        'Para que tenga poca resistencia eléctrica y el transistor pueda manejar más corriente',
        'Para que el transistor ocupe menos área en el chip y sea más barato de fabricar',
        'Para que la base pueda conducir corriente en ambos sentidos'
      ],
      a: 0,
      e: 'La ganancia nace de que casi todos los electrones inyectados atraviesan la base por difusión. Si la base es mucho más ancha que la longitud de difusión, se recombinan y la ganancia cae.'
    },
    {
      t: 'MOSFET',
      q: 'En un MOSFET de enriquecimiento de canal n con V_GS menor que el voltaje de umbral…',
      o: [
        'no se forma la capa de inversión bajo la compuerta y casi no hay corriente de drenaje',
        'la compuerta conduce corriente hacia el sustrato',
        'la corriente es máxima, porque el canal está abierto',
        'el transistor conduce igual que con V_GS alto, pero más lento'
      ],
      a: 0,
      e: 'Por debajo del umbral, el campo de la compuerta no alcanza para atraer suficientes electrones a la superficie y formar el canal. Solo queda una corriente subumbral muy pequeña.'
    }
  ];
  /* Orden fijo de opciones por reactivo (igual para todos los alumnos, para que antes y después sean comparables);
     en el código la opción correcta va primero, aquí se coloca en una posición fija distinta para cada reactivo. */
  const POS = [2, 0, 3, 1, 1, 3, 0, 2, 3, 1];
  const ORD = Q.map((x, i) => {
    const o = x.o.map((_, j) => j).slice(1);
    o.splice(POS[i], 0, 0);
    return o;
  });
  const load = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch (e) {
      return {};
    }
  };
  const save = d => {
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
    } catch (e) {}
  };
  const pct = r => Math.round((100 * r.score) / r.n);
  let fase = 'pre',
    box,
    out;

  function render() {
    const D = load(),
      done = D[fase];
    box.innerHTML = Q.map(
      (x, i) =>
        `<div class="dq" data-i="${i}" role="radiogroup" aria-labelledby="dqh${i}"><span class="dqt"><span class="dqn">${i + 1}</span>${x.t}</span><p class="dqh" id="dqh${i}">${x.q}</p>${ORD[
          i
        ]
          .map(j => {
            const o = x.o[j];
            const sel = done && done.resp[i] === j,
              show = done && fase === 'post';
            return `<label class="dopt${show && j === x.a ? ' good' : ''}${show && sel && j !== x.a ? ' bad' : ''}"><input type="radio" name="dq${i}" value="${j}"${sel ? ' checked' : ''}${done ? ' disabled' : ''}><span>${o}</span></label>`;
          })
          .join('')}${done && fase === 'post' ? `<p class="dexp">${x.e}</p>` : ''}</div>`
    ).join('');
    L.$('#dgsend').disabled = !!done;
    L.$('#dgcode').disabled = !!done;
    if (done) L.$('#dgcode').value = done.codigo;
    summary();
  }
  function summary() {
    const D = load(),
      r = D[fase];
    let h = '';
    if (r)
      h += `<p><b>${fase === 'pre' ? 'Antes' : 'Después'}: ${r.score} de ${r.n} (${pct(r)} %)</b>, el ${new Date(r.fecha).toLocaleDateString('es-MX')}. ${fase === 'pre' ? 'Las respuestas correctas se muestran solo al terminar la fase «Después».' : 'Abajo de cada pregunta está la explicación.'}</p>`;
    if (D.pre && D.post) {
      const a = pct(D.pre),
        b = pct(D.post),
        g = a < 100 ? (b - a) / (100 - a) : null;
      h += `<p>Antes ${a} %, después ${b} %. Ganancia normalizada de Hake: <b>g = ${g === null ? '—' : g.toFixed(2)}</b> <span class="note">(g = (después − antes)/(100 − antes); por arriba de 0.3 suele considerarse una ganancia media)</span>.</p>`;
    }
    out.innerHTML =
      h ||
      '<p class="note">Contesta las diez preguntas y pulsa «Enviar». No hay tiempo límite; si no sabes una respuesta, elige la que te parezca más razonable.</p>';
    L.$('#dgdl').disabled = !(D.pre || D.post);
  }
  function send() {
    const code = L.$('#dgcode')
      .value.trim()
      .replace(/[^\w-]/g, '')
      .slice(0, 24);
    if (!code) {
      out.innerHTML = '<p class="bad">Escribe el código que te dio tu profesor antes de enviar.</p>';
      L.$('#dgcode').focus();
      return;
    }
    const resp = Q.map((x, i) => {
      const c = box.querySelector(`input[name="dq${i}"]:checked`);
      return c ? +c.value : -1;
    });
    const miss = resp.map((r, i) => (r < 0 ? i + 1 : 0)).filter(Boolean);
    if (miss.length) {
      out.innerHTML = `<p class="bad">Falta contestar: ${miss.join(', ')}.</p>`;
      return;
    }
    const D = load();
    D[fase] = {
      instrumento: VER,
      fase,
      codigo: code,
      fecha: new Date().toISOString(),
      resp,
      correctas: resp.map((r, i) => (r === Q[i].a ? 1 : 0)),
      score: resp.filter((r, i) => r === Q[i].a).length,
      n: Q.length
    };
    save(D);
    render();
  }
  function download() {
    const D = load(),
      code = (D.post || D.pre).codigo;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            tecpatl: (window.MANIFEST || {}).version,
            instrumento: VER,
            temas: Q.map(x => x.t),
            antes: D.pre || null,
            despues: D.post || null
          },
          null,
          2
        )
      ],
      { type: 'application/json' }
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `tecpatl-diagnostico-${code}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  L.reg('diagnostico', {
    init() {
      box = L.$('#dgq');
      out = L.$('#dgout');
      L.chips(
        '#dgfase',
        [
          ['pre', 'Antes del curso'],
          ['post', 'Después del curso']
        ],
        'pre',
        v => {
          fase = v;
          render();
        }
      );
      L.$('#dgsend').onclick = send;
      L.$('#dgdl').onclick = download;
      L.$('#dgreset').onclick = () => {
        if (confirm('¿Borrar tus respuestas de esta fase en este navegador?')) {
          const D = load();
          delete D[fase];
          save(D);
          L.$('#dgcode').value = '';
          render();
        }
      };
      render();
    }
  });
  L.diagItems = Q;
})();
