window.Pecera = window.Pecera || {};

(function() {
  const KB = {
    es: [
      {
        keys: ['cruz', 'reprodu', 'huevo', 'bebe', 'cría', 'cria', 'pareja', 'hibrid', 'genet', 'adn', 'arbol'],
        ans: '🧬 Cuando dos peces están felices, bien alimentados y hay lugar en la pecera (menos de 14), se buscan para cortejar y dejan un huevo amarillo en el fondo. ¡Cualquier especie puede cruzarse con otra! Al nacer hereda partes y mutaciones, y en "🔍 Examinar → 🌳 Árbol" podés ver su árbol genealógico.'
      },
      {
        keys: ['com', 'gusano', 'croqueta', 'hambr', 'aprend', 'cerebro', 'mord', 'gust'],
        ans: '🪱 Con la herramienta "Comida" caen gusanos rojos y croquetas doradas. Cada criatura recuerda cuál le gustó más y aprende a preferirla. Si pasan hambre se ponen más flacos y buscan migas cerca del fondo.'
      },
      {
        keys: ['tosen', 'tos', 'verde', 'enferm', 'superpobl', 'mordelon', 'mordelón', 'caza', 'muere', 'morir', 'cementerio'],
        ans: '🤢 El tope saludable es de 10 criaturas (máximo 14). Si la pecera se llena de más, el agua se enturbia, los peces tosen burbujas verdes, se enferman y Mordelón empieza a cazar para equilibrar. Podés liberar lugar mandándole peces a un amigo con "📤 Transferir Pez". Los que fallecen quedan en el "🪦 Cementerio".'
      },
      {
        keys: ['mensajero', 'enviar', 'mandar', 'recibir', 'recib', 'codigo', 'código', 'tarjeta', 'transferir', 'whatsapp'],
        ans: '📤 Para mandar un pez tocá "📤 Transferir Pez", elegí el pez, escribí una dedicatoria y tocá "💬 Enviar por WhatsApp" o "📋 Copiar Mensaje" (o "⬇️ Guardar Tarjeta").\n📥 Quien lo recibe solo tiene que tocar "📥 Recibir Pez", pegar todo el mensaje entero (o cargar la Tarjeta) y tocar "📥 Meter en mi Pecera".'
      },
      {
        keys: ['music', 'música', 'metal', 'rock', 'electro', 'ambient', 'bail', 'ritmo', 'sonido'],
        ans: '🎵 La música cambia el ánimo y el ritmo de nado: con Ambient los diurnos se relajan y duermen; con Rock, Electrónica y Heavy Metal bailan y cabeceán al ritmo del pulso (y Don Pinzas chasquea su pinza en los picos).'
      },
      {
        keys: ['desblo', 'dia', 'día', '10', '100', 'especie', 'estrella', 'caracol', 'pulpo', 'ballena', 'rey', 'medusa', 'foca', 'cocodrilo'],
        ans: '📅 Cada 10 días de juego (del Día 10 al Día 100) se desbloquea una nueva especie para adoptar o cruzar: Estrella, Caracol trepador, Medusa, Don Farol, Foca, Cocodrilo, Ballena, Don Pulpo, Ciclopín y Rey Tridente. Podés acelerar el tiempo con "⏩ 4x" o tocando el Reloj.'
      },
      {
        keys: ['clima', 'agua', 'fria', 'fría', 'calida', 'cálida', 'salada', 'templada', 'noche', 'reloj', 'duerm'],
        ans: '☀️ Tocando el Reloj (arriba a la izquierda) saltás entre Día, Tarde y Noche (de noche duermen los diurnos y salen los nocturnos como Don Pinzas o Mordelón). Tocando la pastilla del Agua alternás entre Templada, Fría (tiemblan), Cálida (bostezan) y Salada (burbujea).'
      },
      {
        keys: ['acarici', 'molest', 'talent', 'habilid', 'pucho', 'blob', 'nerdo', 'pinzas', 'tortug'],
        ans: '✨ Con "Acariciar" los peces se acercan confiados y tiran corazones; con "Molestar" aprenden a huir de tu dedo. Con "Talento" cada especie hace su truco: Don Pucho larga humo, Blobberto se infla y eructa, Nerdo Mar tiembla, Tortugón se esconde y Don Pinzas hace CLACK.'
      },
      {
        keys: ['crear', 'editor', 'galeria', 'galería', 'accesorio', 'pecera', 'tacho', 'arrastr'],
        ans: '🎨 En la barra de abajo podés diseñar Criaturas en 360°, Accesorios 3D (después podés arrastrarlos por el piso o borrarlos tocándolos) y Peceras con tu propia imagen. También podés compartir y bajar creaciones gratis en "🌟 Galería".'
      },
      {
        keys: ['sala', 'chat', 'amigo', 'postal', 'foto', 'video', 'grabar', 'guardar', 'cargar', 'nombre', 'usuario'],
        ans: '👥 En "Salas / Chat" podés cambiar tu nombre arriba a la izquierda, entrar a la sala global o crear una sala privada con código para invitar amigos (en modo Convivencia o Salvaje). Con "📸 Postal" sacás foto de tu pecera, con la tecla "D" grabás video limpio, y con "Guardar / Cargar" guardás tu partida.'
      }
    ],
    en: [
      {
        keys: ['breed', 'cross', 'egg', 'baby', 'mate', 'hybrid', 'dna', 'tree', 'gene'],
        ans: '🧬 When two fish are happy, well-fed, and there is room (under 14 fish), they court and lay a yellow egg on the floor. Any two species can crossbreed! Babies inherit parts and mutations—check "🔍 Inspect → 🌳 Tree" to see their family tree.'
      },
      {
        keys: ['food', 'feed', 'worm', 'pellet', 'hungry', 'learn', 'brain'],
        ans: '🪱 Using "Food" drops red worms and golden pellets. Each creature remembers which one it prefers and learns over time. Hungry fish look thinner and forage near the bottom.'
      },
      {
        keys: ['cough', 'green', 'sick', 'overcrowd', 'predator', 'mordelon', 'hunt', 'die', 'grave'],
        ans: '🤢 Healthy tank cap is 10 creatures (max 14). Overcrowding turns the water murky—fish cough green bubbles, get sick, and Mordelón starts hunting to restore balance. You can free room using "📤 Transfer Fish". Passed fish stay in the "🪦 Graveyard".'
      },
      {
        keys: ['messenger', 'send', 'receive', 'code', 'card', 'transfer', 'export', 'import', 'whatsapp'],
        ans: '📤 To send a fish, click "📤 Transfer Fish", pick a creature, write a note, and click "💬 Send via WhatsApp", "📋 Copy Message", or "⬇️ Save Fish Card".\n📥 To receive one, click "📥 Receive Fish", paste the entire message (or load the card), and click "📥 Add to My Tank".'
      },
      {
        keys: ['music', 'metal', 'rock', 'electro', 'ambient', 'dance', 'beat', 'sound'],
        ans: '🎵 Music changes mood and swimming energy: Ambient relaxes daytime fish to sleep, while Rock, Electronic, and Heavy Metal make creatures bounce and headbang to the beat!'
      },
      {
        keys: ['unlock', 'day', '10', '100', 'species', 'starfish', 'snail', 'octopus', 'whale', 'king'],
        ans: '📅 Every 10 game days (Day 10 through Day 100) unlocks a new species to adopt and crossbreed: Starfish, Snail, Jellyfish, Angler, Seal, Crocodile, Whale, Octopus, Cyclops, and Trident King. Speed up time with "⏩ 4x" or click the Clock.'
      },
      {
        keys: ['water', 'climate', 'cold', 'warm', 'salty', 'mild', 'night', 'clock', 'sleep'],
        ans: '☀️ Click the Clock (top-left) to cycle Day, Sunset, and Night (daytime fish sleep at night while nocturnal ones wake up). Click the Water pill to switch Mild, Cold (shiver), Warm (yawn), or Salty (extra bubbles).'
      },
      {
        keys: ['pet', 'poke', 'talent', 'trick', 'pucho', 'blob', 'nerdo', 'pinzas', 'turtle'],
        ans: '✨ "Pet" builds trust and spawns hearts; "Poke" teaches them to dodge your cursor. "Talent" triggers each species\' special move (smoke rings, puffing up & burping, hiding in shell, claw CLACK, and more).'
      },
      {
        keys: ['create', 'editor', 'gallery', 'prop', 'tank', 'drag', 'delete'],
        ans: '🎨 Use the bottom bar to build 360° Creatures, draggable 3D Props (click a prop in the tank to move or delete it), and custom Tank backgrounds. Share and download community creations free in "🌟 Gallery".'
      },
      {
        keys: ['room', 'chat', 'friend', 'postcard', 'photo', 'video', 'record', 'save', 'load', 'name', 'user'],
        ans: '👥 Open "Rooms / Chat" to set your editable username, join the global room or a private invite room (Peaceful or Wild rules). Use "📸 Postcard" for snapshots, press key "D" for clean video recording, and "Save / Load" to keep a backup file.'
      }
    ]
  };

  let initialized = false;
  let lastLang = null;

  function appendMsg(text, who) {
    const log = document.getElementById('help-ai-log');
    if (!log) return null;
    const div = document.createElement('div');
    div.style.padding = '5px 8px';
    div.style.borderRadius = '8px';
    div.style.lineHeight = '1.3';
    div.style.maxWidth = '94%';
    div.style.whiteSpace = 'pre-line';
    if (who === 'user') {
      div.style.alignSelf = 'flex-end';
      div.style.background = '#364a32';
      div.style.color = '#eaffd9';
      div.style.border = '1.5px solid #0b0d0a';
    } else {
      div.style.alignSelf = 'flex-start';
      div.style.background = '#2a2836';
      div.style.color = '#fff4c8';
      div.style.border = '1.5px solid #0b0d0a';
    }
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }

  function localAnswer(q, lang) {
    const norm = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const list = KB[lang] || KB.es;
    let best = null, bestScore = 0;
    for (const item of list) {
      let sc = 0;
      for (const k of item.keys) {
        const kn = k.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (norm.includes(kn)) sc += kn.length >= 5 ? 2 : 1;
      }
      if (sc > bestScore) { bestScore = sc; best = item; }
    }
    if (best && bestScore > 0) return best.ans;
    return lang === 'en'
      ? '🐠 Good question! In Freakuarium you can feed worms/pellets, pet or poke fish, crossbreed any two species into hybrids, unlock 10 new species every 10 days up to Day 100, switch day/night & water climate, play music to make them dance, or transfer fish between friends. Try asking about breeding, water, music, or transfers!'
      : '🐠 ¡Buena pregunta! En Freakuarium podés dar gusanos/croquetas, acariciar o molestar, cruzar cualquier par de especies, desbloquear 10 especies nuevas hasta el Día 100, cambiar el clima del agua o el reloj, poner música para que bailen, o pasar peces con "📤 Transferir Pez" y "📥 Recibir Pez". ¡Probá preguntando por cruzas, comida, agua o música!';
  }

  async function fetchCloudAnswer(q, lang) {
    const endpoint = window.PECERA_AI_ENDPOINT || Pecera.AyudaIA.endpoint;
    if (!endpoint) return null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, lang, game: 'Freakuarium' }),
        signal: ctrl.signal
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.answer || data.reply || data.text || null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  function renderChips() {
    const box = document.getElementById('help-ai-chips');
    if (!box) return;
    const chips = (Pecera.I18N[Pecera.lang] || Pecera.I18N.es).helpAiChips || [];
    box.innerHTML = '';
    chips.forEach(txt => {
      const b = document.createElement('button');
      b.className = 'mini-btn';
      b.textContent = txt;
      b.onclick = () => Pecera.AyudaIA.ask(txt);
      box.appendChild(b);
    });
  }

  function refreshLang() {
    const t = Pecera.t;
    const ttl = document.getElementById('help-ai-title');
    const inp = document.getElementById('help-ai-in');
    const btn = document.getElementById('help-ai-btn');
    const log = document.getElementById('help-ai-log');
    if (ttl) ttl.textContent = t('helpAiTitle');
    if (inp) inp.placeholder = t('helpAiPh');
    if (btn) btn.textContent = t('helpAiBtn');
    renderChips();
    if (log && (!initialized || lastLang !== Pecera.lang)) {
      if (!initialized) {
        log.innerHTML = '';
        appendMsg(t('helpAiGreeting'), 'ai');
        initialized = true;
      } else if (log.children.length === 1) {
        log.innerHTML = '';
        appendMsg(t('helpAiGreeting'), 'ai');
      }
      lastLang = Pecera.lang;
    }
  }

  async function ask(presetText) {
    const inp = document.getElementById('help-ai-in');
    const q = (typeof presetText === 'string' ? presetText : (inp ? inp.value : '')).trim();
    if (!q) return;
    if (inp && typeof presetText !== 'string') inp.value = '';
    appendMsg(q, 'user');

    const lang = Pecera.lang || 'es';
    const pending = appendMsg(Pecera.t('helpAiThinking'), 'ai');
    const cloud = await fetchCloudAnswer(q, lang);
    const answer = cloud || localAnswer(q, lang);
    if (pending) pending.textContent = answer;
    const log = document.getElementById('help-ai-log');
    if (log) log.scrollTop = log.scrollHeight;
  }

  Pecera.AyudaIA = {
    endpoint: null,
    ask,
    refreshLang
  };
})();