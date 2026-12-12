SLIDES = [
    dict(
        id="s01", kicker="INTRO · 01", title="Noesis Studio",
        image="../docs/screenshots/studio.png", mode="cover",
        body='''
        <div class="cover-copy">
          <div class="eyebrow">AUDIO-REACTIVE HYDRA ENGINE</div>
          <h1>Noesis<span>Studio</span></h1>
          <p class="lead">Un motor unificado, 75 escenas, editor visual y grabación sincronizada.</p>
          <div class="chips">
            <span>FFT</span><span>CQT</span><span>Wavelets</span><span>Onset</span><span>Chroma</span><span>Web Worker</span>
          </div>
          <p class="tiny">Hydra Music Recorder · 2026</p>
        </div>
        <figure class="cover-shot"><img src="../docs/screenshots/studio.png" alt=""></figure>
        ''',
        narr="Noesis Studio es un motor audiorreactivo para Hydra. La idea es sencilla: analizar el audio una sola vez y repartir esas medidas entre todas las escenas. Antes cada patch tenía su propia forma de escuchar; ahora hay un solo motor, una sola interpretación del sonido y una biblioteca común. En este vídeo te enseño cómo funciona por dentro, qué mide, cómo se usa, qué escenas incluye y cómo se grabó y se probó. También te enseño lo que todavía falla y lo que viene después. La intención no es vender humo: es que entiendas el sistema y puedas usarlo o modificarlo.",
    ),
    dict(
        id="s02", kicker="PROBLEMA · 02", title="Parches rotos, visuales a tirones",
        body='''
        <div>
          <div class="eyebrow">LO QUE FALLABA</div>
          <h2>Muchos parches, poca señal común.</h2>
          <p class="lead">Cada canción vieja traía su propia forma de medir el audio. Unas usaban FFT, otras impulso, otras el bajo. El resultado era incoherente y difícil de mantener.</p>
          <div class="three">
            <div class="card"><span class="tag">01</span><h3>Compatibilidad</h3><p>Parches de tres generaciones con nombres y señales distintas.</p></div>
            <div class="card"><span class="tag">02</span><h3>Movimiento</h3><p>Impulsos que cortaban el anterior y visuales a tirones.</p></div>
            <div class="card"><span class="tag">03</span><h3>Ruido</h3><p>Micrófono ambiente disparando la escena sin control.</p></div>
          </div>
        </div>
        ''',
        narr="El problema no era Hydra: era la capa de audio. Cada canción antigua esperaba nombres distintos, señales distintas y a veces un impulso que se quedaba pegado. Había parches que usaban FFT, otros usaban una envolvente, otros el bajo y otros un valor global. Cuando cambiabas de escena, el motor cambiaba de comportamiento. Además, los impulsos cortaban el movimiento anterior y el micrófono captaba ruido de sala. Noesis Studio nace para unificar esa capa sin romper los parches que ya funcionaban.",
    ),
    dict(
        id="s03", kicker="PRODUCTO · 03", title="Un motor, tres piezas",
        image="../docs/screenshots/studio-scenes.png", mode="split",
        body='''
        <div>
          <div class="eyebrow">QUÉ ES</div>
          <h2>Motor, biblioteca y estudio.</h2>
          <p class="lead">Noesis Studio une el motor DSP, la biblioteca de escenas y la interfaz de edición. Todo vive en una sola página y comparte el mismo estado de audio.</p>
          <ul class="clean">
            <li>Motor de audio con FFT, CQT, wavelets, onset, tempo y croma.</li>
            <li>75 escenas en 8 carpetas con previews animadas.</li>
            <li>Editor de código Hydra, parámetros en vivo y exportación de patch.</li>
            <li>Grabación de audio y vídeo sincronizados.</li>
          </ul>
        </div>
        <figure class="shot"><img src="../docs/screenshots/studio-scenes.png" alt=""><figcaption>La biblioteca de escenas con carpetas y previews.</figcaption></figure>
        ''',
        narr="Noesis Studio tiene tres piezas. La primera es el motor: analiza el audio y publica una interpretación común. La segunda es la biblioteca: setenta y cinco escenas agrupadas en ocho carpetas, con previews animadas y búsqueda. La tercera es el estudio: código Hydra editable, parámetros en vivo, HUD, grabación y exportación. Todo vive en la misma página y comparte el mismo estado. Eso significa que puedes cambiar de escena sin reiniciar el motor y que el HUD siempre enseña lo que el motor está midiendo.",
    ),
    dict(
        id="s04", kicker="ARQUITECTURA · 04", title="DSP, worker y estudio",
        image="../docs/screenshots/studio-editor.png", mode="split-rev",
        body='''
        <figure class="shot"><img src="../docs/screenshots/studio-editor.png" alt=""><figcaption>Editor de escenas y parámetros en vivo.</figcaption></figure>
        <div>
          <div class="eyebrow">TRES CAPAS</div>
          <h2>Analizar, repartir, dibujar.</h2>
          <p class="lead">El DSP vive en `src/dsp`; el extractor y el motor en `src/audio`; el worker evita competir con el render; la compatibilidad y el runtime de escenas mantienen los parches antiguos.</p>
          <pre class="formula">audio → analyser → FeatureExtractor
       → worker → ENGINE + impulse + f_bajo()
       → Hydra</pre>
          <p class="tiny">La UI solo dibuja y edita. El motor no sabe de Hydra; Hydra no sabe de FFT.</p>
        </div>
        ''',
        narr="Por dentro hay tres capas. La capa de DSP contiene FFT, CQT, wavelets, YIN, onset, tempo y croma. La capa de audio contiene el motor, el extractor de características, el worker y la compatibilidad. La capa de escena contiene el runtime y la interfaz. El motor no sabe de Hydra, y Hydra no sabe de FFT: se comunican por un contrato pequeño de valores. Esa separación es lo que permite cambiar el motor sin reescribir las escenas y cambiar las escenas sin tocar el análisis.",
    ),
    dict(
        id="s05", kicker="PIPELINE · 05", title="De la muestra al color",
        body='''
        <div class="pipeline-copy">
          <div class="eyebrow">EL VIAJE COMPLETO</div>
          <h2>Una muestra, muchas medidas.</h2>
          <div class="flow">
            <span>Audio</span><i>→</i><span>Analyser</span><i>→</i><span>FFT</span><i>→</i><span>CQT</span><i>→</i><span>Wavelet</span><i>→</i><span>Onset</span><i>→</i><span>Tempo</span><i>→</i><span>Chroma</span><i>→</i><span>ENGINE</span><i>→</i><span>Hydra</span>
          </div>
          <p class="lead">Cada bloque de muestras pasa por el mismo camino. El worker devuelve un objeto de características y el motor lo publica en globales compatibles.</p>
          <ul class="clean">
            <li>`ENGINE.bands` y `ENGINE.val` para los parches actuales.</li>
            <li>`f_infra()`, `f_bajo()`, `impulse.*` y `BASS_STATE` para los antiguos.</li>
            <li>`ENGINE.smooth*` para los presets y las escenas suaves.</li>
          </ul>
        </div>
        ''',
        narr="El recorrido es siempre el mismo. El navegador captura muestras, el analizador entrega un bloque de tiempo y el extractor calcula FFT, CQT, wavelets, pitch, onset, tempo y croma. Si el worker está disponible, ese cálculo ocurre en un hilo aparte; si falla, vuelve al hilo principal. El resultado se publica en un objeto de características y en las globales de compatibilidad. Después, cada escena decide qué parte usa: unas usan las bandas, otras el impulso, otras el pitch o el croma. Hydra solo dibuja.",
    ),
    dict(
        id="s06", kicker="FFT + BANDAS · 06", title="El nivel y las bandas",
        image="../docs/screenshots/studio-audio-compact.png", mode="split",
        body='''
        <div>
          <div class="eyebrow">FFT 8192</div>
          <h2>Medir, normalizar, suavizar.</h2>
          <p class="lead">La FFT entrega el espectro. De ahí salen RMS, peak, centroide, planitud, ZCR y siete bandas: sub, bass, lowMid, mid, highMid, high y air.</p>
          <pre class="formula">dB = 20·log10(mag)
norm = clamp((dB − dbMin)/(dbMax − dbMin))
banda = RMS de bins en el rango</pre>
          <p class="tiny">AGC lento por banda y foco de bandas evitan que un agudo quede a cero o que el bajo se lo coma todo.</p>
        </div>
        <figure class="shot"><img src="../docs/screenshots/studio-audio-compact.png" alt=""><figcaption>Panel de audio, motor y presets.</figcaption></figure>
        ''',
        narr="La FFT es la base. Analizamos una ventana de ocho mil ciento noventa y dos muestras y obtenemos el espectro. De ahí salen el nivel, el pico, el centroide, la planitud espectral, la tasa de cruces por cero y siete bandas. Cada banda se normaliza en decibelios y luego se suaviza. Además hay un AGC lento por banda para que los agudos no queden casi a cero y un foco de bandas para que el preset decida qué pesa más. Sin esa normalización, el bajo se lo comía todo y los agudos casi no movían nada.",
    ),
    dict(
        id="s07", kicker="CQT · 07", title="Notas, no solo frecuencias",
        image="../docs/previews/c02-chroma.webp", mode="split-rev",
        body='''
        <figure class="shot"><img src="../docs/previews/c02-chroma.webp" alt=""><figcaption>Croma y color por nota.</figcaption></figure>
        <div>
          <div class="eyebrow">CONSTANT-Q</div>
          <h2>Bins musicales.</h2>
          <p class="lead">La CQT reparte el espectro en bins logarítmicos. Con doce bins por octava, cada bin se acerca a un semitono.</p>
          <pre class="formula">f(k) = fmin · 2^(k / binsPerOctave)
pico = argmax CQT
tone = log2(f / 55) / log2(2000 / 55)</pre>
          <ul class="clean">
            <li>Pico de nota para color y pitch.</li>
            <li>Energía por banda para separar grave y agudo.</li>
            <li>Ochenta y cinco bins entre 32,7 y 4186 Hz.</li>
          </ul>
        </div>
        ''',
        narr="La CQT no es una FFT con otro nombre. Reparte la frecuencia en bins logarítmicos, así que cada octava tiene el mismo número de bins. Con doce bins por octava, cada bin se parece a un semitono. Eso nos permite sacar un pico de nota, una energía por banda y un color más musical. En Noesis la CQT tiene ochenta y cinco bins entre treinta y dos coma siete y cuatro mil ciento ochenta y seis hercios. El pico se usa para el tono y la energía por banda para separar grave y agudo.",
    ),
    dict(
        id="s08", kicker="WAVELETS · 08", title="Transientes y escalas",
        image="../docs/previews/noesis.webp", mode="split",
        body='''
        <div>
          <div class="eyebrow">DWT + CWT</div>
          <h2>El ataque también es una forma.</h2>
          <p class="lead">La DWT de Haar separa detalles por nivel y mide transientes. La CWT de Morlet mira escalas y dibuja un escalograma.</p>
          <pre class="formula">DWT → detalles[0] = transiente
CWT → escalograma por escala</pre>
          <p class="tiny">Los transientes alimentan el impulso y las escenas de golpe; no sustituyen al onset, lo complementan.</p>
        </div>
        <figure class="shot"><img src="../docs/previews/noesis.webp" alt=""><figcaption>Noesis: CQT + wavelets + onset.</figcaption></figure>
        ''',
        narr="Las wavelets añaden una mirada distinta. La transformada discreta de Haar separa la señal en niveles de detalle y aproximación; el primer detalle sirve para medir transientes, esos ataques cortos que no siempre son un golpe de batería. La transformada continua de Morlet mira escalas y produce un escalograma. En Noesis no sustituyen al onset: lo complementan. Los transientes alimentan el impulso y las escenas de golpe, y el escalograma se puede usar para color o textura. La ventaja es que ves el ataque en el tiempo y también en frecuencia.",
    ),
    dict(
        id="s09", kicker="ONSET + TEMPO · 09", title="Golpes, pulso y voz",
        image="../docs/screenshots/studio-hud.png", mode="split-rev",
        body='''
        <figure class="shot"><img src="../docs/screenshots/studio-hud.png" alt=""><figcaption>HUD con bandas, onset, pitch, croma y tonalidad.</figcaption></figure>
        <div>
          <div class="eyebrow">CUÁNDO, NO SOLO CUÁNTO</div>
          <h2>El flujo espectral detecta ataques.</h2>
          <p class="lead">El onset usa flujo espectral con umbral adaptativo. De ahí salen kick, snare, hat, voz y actividad.</p>
          <ul class="clean">
            <li>Kick: subida de energía en sub + bass.</li>
            <li>Snare: flujo en medios.</li>
            <li>Hat: agudos + cruces por cero.</li>
            <li>Voz: energía, ZCR y planitud.</li>
          </ul>
          <p class="tiny">Tempo estima BPM con armónicos y un prior de 120; la histéresis evita dobles golpes.</p>
        </div>
        ''',
        narr="El nivel dice cuánto, pero no cuándo. Para eso está el onset. Usamos flujo espectral, que mide cuánto sube el espectro respecto al bloque anterior, con un umbral adaptativo y una histéresis para no disparar dos veces el mismo golpe. De ahí salen kick, snare, hat y voz. El kick mira la subida de energía en sub y bass; el snare, el flujo en medios; el hat, los agudos y los cruces por cero; la voz, la energía, la planitud y el ZCR. El tempo estima BPM y beat, y la histéresis evita dobles golpes.",
    ),
    dict(
        id="s10", kicker="CROMA · 10", title="Doce clases y una tonalidad",
        image="../docs/screenshots/studio-hud.png", mode="split",
        body='''
        <div>
          <div class="eyebrow">PERFIL CROMÁTICO</div>
          <h2>De frecuencia a nota.</h2>
          <p class="lead">El croma agrupa la energía en doce clases de altura. Después estimamos tonalidad mayor o menor con el perfil de Krumhansl.</p>
          <div class="chips"><span>C</span><span>C#</span><span>D</span><span>D#</span><span>E</span><span>F</span><span>F#</span><span>G</span><span>G#</span><span>A</span><span>A#</span><span>B</span></div>
          <p class="tiny">El croma no decide la nota de un solo golpe; describe la mezcla. La tonalidad es una pista, no una verdad absoluta.</p>
        </div>
        <figure class="shot"><img src="../docs/screenshots/studio-hud.png" alt=""><figcaption>Croma y tonalidad en el HUD.</figcaption></figure>
        ''',
        narr="El croma es otra forma de mirar el espectro. En vez de quedarnos con un pico, repartimos la energía entre doce clases de altura: do, do sostenido, re, y así hasta si. Después comparamos ese perfil con los perfiles de Krumhansl para estimar si la tonalidad se parece más a mayor o a menor. No es una transcripción: es una pista de color. Una canción puede modular o tener acordes, así que la tonalidad se mueve. En el HUD lo ves como doce barras y un nombre; en las escenas se usa para teñir o para modular.",
    ),
    dict(
        id="s11", kicker="SUAVIZADO · 11", title="Que no corte el impulso",
        image="../docs/screenshots/studio-audio-compact.png", mode="split-rev",
        body='''
        <figure class="shot"><img src="../docs/screenshots/studio-audio-compact.png" alt=""><figcaption>Suavizado, AGC y presets de motor.</figcaption></figure>
        <div>
          <div class="eyebrow">CONTROL DE DINÁMICA</div>
          <h2>Ataque rápido, caída lenta.</h2>
          <p class="lead">El suavizado usa constantes de ataque y liberación. La idea es que un golpe se sienta, pero que no corte el movimiento anterior.</p>
          <pre class="formula">attack = smooth · 0.18
release = smooth · 0.9
coeff = 1 − exp(−dt / tau)</pre>
          <ul class="clean">
            <li>`smoothing` global para bandas, nivel, tono y onset.</li>
            <li>`bandFocus` para elegir graves, medios, agudos o voz.</li>
            <li>`bandAgc` para que ninguna banda quede a cero.</li>
          </ul>
        </div>
        ''',
        narr="El suavizado no es un filtro bonito: es una decisión musical. Usamos un ataque rápido y una liberación lenta para que el golpe se sienta, pero no corte el movimiento anterior. El parámetro smoothing controla ese equilibrio. Además, bandFocus elige qué bandas pesan más: graves, medios, agudos o voz. Y bandAgc normaliza lentamente cada banda para que los agudos no queden a cero. Los presets de motor combinan ganancia, filtro live, suavizado, foco y sensibilidades para que no tengas que ajustar catorce controles a mano.",
    ),
    dict(
        id="s12", kicker="BIBLIOTECA · 12", title="75 escenas, 8 carpetas",
        image="../docs/screenshots/studio-scenes.png", mode="split",
        body='''
        <div>
          <div class="eyebrow">BIBLIOTECA</div>
          <h2>De simples a completas.</h2>
          <p class="lead">Las escenas están agrupadas por dificultad y propósito, con previews animadas reales.</p>
          <div class="chips"><span>básicas · 18</span><span>ritmo · 7</span><span>esferas · 3</span><span>canciones · 11</span><span>completas · 6</span><span>shaders · 10</span><span>geometría · 10</span><span>texturas · 10</span></div>
          <ul class="clean">
            <li>Botón para plegar o desplegar todas las carpetas.</li>
            <li>Búsqueda por título, carpeta, id o etiqueta.</li>
            <li>Preview WebP animada de cada patch.</li>
          </ul>
        </div>
        <figure class="shot"><img src="../docs/screenshots/studio-scenes.png" alt=""><figcaption>Vista de escenas con carpetas y previews.</figcaption></figure>
        ''',
        narr="La biblioteca tiene setenta y cinco escenas en ocho carpetas. Las básicas son dieciocho: ruido, osciladores, gradientes, formas, Voronoi y clásicos. Ritmo tiene siete: pulso, barras de bajo, anillos de onset, espectro, pulso suave, paleta por frecuencia y anillos suaves. Esferas tiene tres. Canciones tiene once. Completas tiene seis: Noesis, croma, tempo, sinestesia, órbita espectral y bloom suave. Shaders tiene diez escenas con GLSL propio: plasma, túnel, Julia, metaballs, FBM, semitono, Mandelbrot, raymarch, kaleido y Voronoi. Geometría tiene diez: rejilla hexagonal, muaré, estrellas, tesseracto, retícula, espiral, concéntricos, tablero, triángulos y malla de alambre. Texturas tiene diez: células, coral, venas, musgo, fluido, líneas de barrido, desplazamiento RGB, glitch de bloques, VHS y estela fantasma. Cada escena tiene una preview WebP animada real, no unas iniciales. Y puedes plegar o desplegar todas las carpetas con un botón.",
    ),
    dict(
        id="s12a", kicker="SHADERS · 12B", title="GLSL propio, no solo Hydra",
        body='''
        <div>
          <div class="eyebrow">SHADERS EN EL CÓDIGO</div>
          <h2>Cuando Hydra no basta.</h2>
          <p class="lead">Además de las funciones de Hydra, la biblioteca incluye diez escenas con GLSL propio mediante `setFunction`: plasma, túnel, Julia, metaballs, FBM, semitono, Mandelbrot, raymarch, kaleido y Voronoi.</p>
          <pre class="formula">setFunction({
  name: 'shPlasma',
  type: 'coord',
  inputs: [{ name: 'scale', type: 'float' }],
  glsl: `return _st + 0.05 * vec2(sin(...));`
})
osc(10).shPlasma(() => 3 + bass() * 4).out(o0)</pre>
          <ul class="clean">
            <li>El shader recibe las bandas del motor como uniforms.</li>
            <li>Hay diez escenas de geometría y diez de texturas.</li>
            <li>Si el shader es muy caro, baja la resolución o usa el preset Suave.</li>
          </ul>
        </div>
        ''',
        narr="No todas las escenas se pueden hacer solo con las funciones de Hydra. Por eso la biblioteca incluye diez escenas con GLSL propio usando set function. Hay plasma, túnel, Julia, metaballs, FBM, semitono, Mandelbrot, raymarch, kaleido y Voronoi. El shader recibe las bandas del motor como uniforms: el bajo mueve la escala o la distorsión, y los agudos mueven el detalle. Además hay diez escenas de geometría y diez de texturas, desde una rejilla hexagonal hasta una estela fantasma. Si un shader es muy caro, baja la resolución o usa el preset Suave. La idea es la misma: el shader no manda sobre la música, la escucha.",
    ),
    dict(
        id="s13", kicker="EDITOR · 13", title="Código, parámetros y patch",
        image="../docs/screenshots/studio-editor.png", mode="split-rev",
        body='''
        <figure class="shot"><img src="../docs/screenshots/studio-editor.png" alt=""><figcaption>Editor de código Hydra y parámetros de escena.</figcaption></figure>
        <div>
          <div class="eyebrow">EDITOR UNIVERSAL</div>
          <h2>Cambiar sin reiniciar.</h2>
          <p class="lead">Puedes editar el código Hydra, aplicar, recargar y ajustar parámetros en vivo. El patch se puede exportar e importar como `.js`.</p>
          <ul class="clean">
            <li>`Ctrl+Enter` aplica el código.</li>
            <li>`Ctrl+S` descarga la escena JSON.</li>
            <li>`P` guarda una captura PNG.</li>
            <li>`R` oculta la interfaz para ver solo el visual.</li>
          </ul>
          <p class="tiny">Los parámetros de escena se exponen como `param(name)` y se pueden cambiar sin tocar el código.</p>
        </div>
        ''',
        narr="El editor es universal. Puedes escribir o pegar código Hydra, aplicar con control enter, recargar la escena guardada y cambiar los parámetros en vivo. Cada escena puede declarar sus propios parámetros, y el editor los convierte en controles sin escribir HTML. También puedes exportar el patch actual como archivo JavaScript e importar otro patch para probarlo. La escena se descarga como JSON, y el atajo control s hace lo mismo. Con la tecla P guardas una captura PNG, y con R ocultas la interfaz para ver solo el visual.",
    ),
    dict(
        id="s14", kicker="GALERÍA · 14", title="De nebulosas a esferas",
        body='''
        <div>
          <div class="eyebrow">ALGUNOS VISUALES</div>
          <h2>El mismo motor, muchas formas.</h2>
          <p class="lead">Las escenas usan las mismas medidas de formas distintas: color por pitch, máscaras por bandas, esferas por bajo y feedback por onset.</p>
        </div>
        <div class="gallery">
          <figure><img src="../docs/screenshots/studio-sinestesia.png" alt=""><figcaption>Sinestesia · CQT + feedback</figcaption></figure>
          <figure><img src="../docs/screenshots/studio-zozobra.png" alt=""><figcaption>Zozobra · esfera 3D</figcaption></figure>
          <figure><img src="../docs/screenshots/studio-esfera-ameba.png" alt=""><figcaption>Esfera ameba · máscara + textura</figcaption></figure>
          <figure><img src="../docs/screenshots/studio-eye-in-the-sky.png" alt=""><figcaption>Eye in the Sky · clásico</figcaption></figure>
        </div>
        ''',
        narr="No todas las escenas usan la misma medida. Sinestesia usa el pico de CQT y el feedback para teñir y arrastrar. Zozobra usa el bajo y el onset para mover una esfera tridimensional. Esfera ameba usa una máscara y textura para que la forma respire. Eye in the Sky es un clásico que ahora recibe el mismo motor y reacciona sin cambiar su código. Aurora usa ruido y sub, y las escenas nuevas usan bandas suaves, croma y tempo. La idea es que el motor no imponga una estética: que cada patch decida qué mira y cómo lo pinta.",
    ),
    dict(
        id="s15", kicker="MICRÓFONO · 15", title="Menos ruido, más señal",
        image="../docs/screenshots/studio-audio-compact.png", mode="split",
        body='''
        <div>
          <div class="eyebrow">ENTRADA LIVE</div>
          <h2>Capturar sin disparar.</h2>
          <p class="lead">El micrófono pasa por supresión de ruido, control automático de ganancia, highpass y compresor. La ganancia live y el filtro se ajustan desde el panel.</p>
          <pre class="formula">getUserMedia({ noiseSuppression: true,
  autoGainControl: true, echoCancellation: true })
highpass 80 Hz → compressor → analyser</pre>
          <p class="tiny">Si aún hay ruido: baja ganancia live, sube filtro grave live y prueba el preset Suave.</p>
        </div>
        <figure class="shot"><img src="../docs/screenshots/studio-audio-compact.png" alt=""><figcaption>Ganancia live, filtro grave y presets.</figcaption></figure>
        ''',
        narr="La entrada de micrófono era la parte más ruidosa. Ahora pedimos supresión de ruido, control automático de ganancia y cancelación de eco, y además pasamos la señal por un highpass y un compresor antes del analizador. En el panel tienes ganancia live y filtro grave live para ajustar sin tocar código. Si el ambiente sigue siendo bestial, baja la ganancia, sube el filtro y usa el preset Suave. La grabación se hace después del compresor, así que también se beneficia. No es magia: es quitar lo que no es música antes de medir.",
    ),
    dict(
        id="s15a", kicker="ONSET MANUAL · 15B", title="Clic izquierdo, toda la escena",
        body='''
        <div>
          <div class="eyebrow">ONSETS POR CLIC</div>
          <h2>El clic sustituye a la canción.</h2>
          <p class="lead">En el panel Audio hay un interruptor: <b>Onsets por clic</b>. Activado, el clic izquierdo sobre el lienzo genera un impulso que sustituye a las bandas y onsets del audio: la escena responde al clic, no a la canción. Desactivado, vuelve la reactividad del audio.</p>
          <pre class="formula">onset-click = ON
bandas / RMS / pitch / tempo = click
onset = click
audio = solo reproducción y grabación</pre>
          <ul class="clean">
            <li>También mueve shaders y escenas que usan bandas.</li>
            <li>El audio sigue sonando y se graba igual.</li>
            <li>Útil para marcar golpes a mano sobre una pista externa.</li>
          </ul>
          <p class="tiny">Clic izquierdo en el lienzo = golpe. Sin clic, todas las features manuales valen cero.</p>
        </div>
        ''',
        narr="Algunas escenas no usan solo los onsets: los shaders, por ejemplo, reaccionan a las bandas. Por eso el clic no debe limitarse a sustituir el onset: tiene que sustituir todo lo que mueve la escena. Al activar Onsets por clic, el clic izquierdo genera un impulso que se convierte en bandas, RMS, pitch, tempo y onset. La escena responde al clic, no a la canción. Los shaders también responden. El audio sigue sonando y grabándose. Al desactivar el interruptor, vuelve la reactividad del audio.",
    ),
    dict(
        id="s16", kicker="GRABACIÓN · 16", title="Audio y vídeo sincronizados",
        image="../docs/screenshots/studio.png", mode="split-rev",
        body='''
        <figure class="shot"><img src="../docs/screenshots/studio.png" alt=""><figcaption>Grabación de audio y vídeo en un WebM.</figcaption></figure>
        <div>
          <div class="eyebrow">UN SOLO ARCHIVO</div>
          <h2>Lo que ves es lo que suena.</h2>
          <p class="lead">El canvas captura vídeo y el motor captura audio. Las dos pistas se juntan en un WebM VP9 + Opus.</p>
          <ul class="clean">
            <li>El audio sale del mismo grafo que analiza.</li>
            <li>El vídeo sale del canvas de Hydra.</li>
            <li>El botón Grabar cambia a rojo mientras graba.</li>
          </ul>
          <p class="tiny">No hay que sincronizar a mano: las pistas se crean juntas y se cierran juntas.</p>
        </div>
        ''',
        narr="La grabación no es una captura de pantalla. El canvas de Hydra entrega una pista de vídeo y el motor entrega una pista de audio; las dos se juntan en un solo archivo WebM con vídeo VP9 y audio Opus. El audio sale del mismo grafo que está analizando, así que lo que ves y lo que suena van juntos. Mientras grabas, el botón cambia a rojo y el estado de grabación se marca en la barra. Al parar, se cierran las pistas y se descarga el archivo. No hay que alinear nada a mano.",
    ),
    dict(
        id="s17", kicker="BACKTEST · 17", title="Probar con audio real",
        body='''
        <div>
          <div class="eyebrow">LAST WINDOW</div>
          <h2>No solo mirar: medir.</h2>
          <p class="lead">El backtest usa ocho pistas reales de Last Window, decodifica un fragmento con ffmpeg y compara los presets sobre las mismas muestras.</p>
          <ul class="clean">
            <li>FFT 8192, hop 4096, mono 44.1 kHz.</li>
            <li>Onset, pitch, tempo y CQT activos.</li>
            <li>Equilibrado, Graves, Agudos y Voz.</li>
            <li>Mediana y p95, no solo media.</li>
          </ul>
          <p class="tiny">El objetivo es detectar regresiones al tocar el motor, no enseñar un número bonito.</p>
        </div>
        ''',
        narr="Para probar el motor no basta con mirar un visual. Usamos ocho pistas reales de Last Window, decodificamos veinticinco segundos con ffmpeg y pasamos las mismas muestras por cuatro presets. Medimos bandas FFT, bandas CQT, pico de CQT, pitch, BPM y golpes por segundo. No reportamos solo la media: reportamos mediana y percentil noventa y cinco, porque una pista rara no debe decidir el resultado. El backtest se ejecuta con un comando y guarda un JSON de línea base. Si un cambio rompe la respuesta de Graves o de Agudos, el test de regresión falla.",
    ),
    dict(
        id="s17a", kicker="DIAGNÓSTICO · 18", title="El motor medía; la escena no",
        body='''
        <div>
          <div class="eyebrow">LO QUE SEGUÍA FALLANDO</div>
          <h2>El backtest del motor no bastaba.</h2>
          <p class="lead">El backtest anterior demostraba que el motor separaba Graves y Agudos, pero no que cada escena respondiera de verdad al bajo. En uso real seguía habiendo tres síntomas.</p>
          <div class="three">
            <div class="card"><span class="tag">01</span><h3>Temblor</h3><p>Cambios bruscos de impulso y AGC hacían vibrar la imagen.</p></div>
            <div class="card"><span class="tag">02</span><h3>Sin respuesta</h3><p>Muchas escenas no se movían al sonar el bajo.</p></div>
            <div class="card"><span class="tag">03</span><h3>Negro</h3><p>Noesis y otras escenas se iban a negro por feedback y contraste.</p></div>
          </div>
          <p class="tiny">La causa: el backtest medía el motor, no la escena; la captura del canvas y la animación propia de Hydra ensuciaban la medida.</p>
        </div>
        ''',
        narr="El backtest del motor demostraba que Graves separaba el bajo, pero no demostraba que cada escena respondiera al bajo. En uso real seguía habiendo tres síntomas. El primero era temblor: los impulsos y el AGC cambiaban demasiado rápido y la imagen vibraba. El segundo era falta de respuesta: muchas escenas no se movían al sonar el bajo. El tercero era negro: Noesis y otras escenas se iban a negro por el feedback y el contraste. La causa era doble: el backtest medía las características del motor, no la respuesta de la escena, y la captura del canvas y la animación propia de Hydra ensuciaban la medida. Por eso hacía falta un backtest de escenas, no otro parche a ciegas.",
    ),
    dict(
        id="s17b", kicker="MÉTODO · 19", title="Separar, alinear y capturar",
        body='''
        <div>
          <div class="eyebrow">CÓMO SE MIDE</div>
          <h2>La misma ventana para todo.</h2>
          <p class="lead">El benchmark usa Demucs para separar bajo y batería, ffmpeg para decodificar la misma ventana y Chrome headless para reproducir el mix real sin sonido audible.</p>
          <pre class="formula">Demucs htdemucs → bass.wav + drums.wav
ffmpeg -ss 20 -t 3 → mono f32 44.1 kHz
Chrome --mute-audio → mix real
rAF → canvas 32×32 + ENGINE en el mismo frame</pre>
          <ul class="clean">
            <li>No se versiona audio ni stems.</li>
            <li>La verdad sale del stem, no del visual.</li>
            <li>El motor analiza el mix, igual que en la UI.</li>
          </ul>
        </div>
        ''',
        narr="El método separa, alinea y captura. Primero Demucs separa el bajo y la batería. Si el manifest de Last Window ya tiene stems, se reutilizan; si no, se ejecuta htdemucs. Después ffmpeg decodifica exactamente la misma ventana temporal del mix, del bajo y de la batería a mono, cuarenta y cuatro punto uno kilohercios. La verdad de referencia se calcula a sesenta hercios: envolvente del bajo, onsets de bajo, onsets de bombo y caja, y envolvente de agudos. Después Chrome headless reproduce el mix real con mute audio y en cada frame captura el canvas y el estado del motor en el mismo instante. No se versiona ni el audio ni los stems.",
    ),
    dict(
        id="s17c", kicker="CONTROLADO · 20", title="La prueba que quita el ruido",
        body='''
        <div>
          <div class="eyebrow">PRUEBA CONTROLADA</div>
          <h2>Congelar Hydra e inyectar el stem.</h2>
          <p class="lead">La correlación en tiempo real es ruidosa porque el visual tiene su propia animación. Para medir la respuesta de la escena se congela el tiempo de Hydra y se inyectan los valores reales del stem en el mismo objeto ENGINE que ve la UI.</p>
          <pre class="formula">speed = 0
ENGINE.bands = verdad del stem
ENGINE.onset = onsets del stem
tick(1/60) → canvas → diferencia</pre>
          <ul class="clean">
            <li>Prueba controlada: mide la escena sin el ruido del reloj.</li>
            <li>Prueba real: reproduce el mix y mide latencia y cobertura.</li>
            <li>Las dos se reportan; no se sustituyen.</li>
          </ul>
        </div>
        ''',
        narr="La correlación en tiempo real es ruidosa. El visual tiene su propia animación: el tiempo, los osciladores y el feedback cambian aunque el bajo no cambie. Por eso además de la prueba real hay una prueba controlada. En ella se congela el tiempo de Hydra y se inyectan los valores reales del stem en el mismo objeto ENGINE que ve la interfaz. Así se mide la respuesta de la escena sin el ruido del reloj ni de la animación propia. La prueba controlada no reproduce el audio en el navegador: usa la verdad del stem y el mismo motor. La prueba real sí reproduce el mix y mide latencia y cobertura. Las dos se reportan y no se sustituyen.",
    ),
    dict(
        id="s17d", kicker="MÉTRICAS · 21", title="Qué se mide y qué se exige",
        body='''
        <div>
          <div class="eyebrow">MÉTRICAS</div>
          <h2>Números con definición.</h2>
          <table class="table">
            <tr><th>Métrica</th><th>Qué mide</th><th>Umbral</th></tr>
            <tr><td>Correlación de bajo</td><td>Movimiento vs envolvente + onsets del bajo, lag 0–500 ms</td><td>≥ 80 % de escenas</td></tr>
            <tr><td>Cobertura</td><td>% de onsets con respuesta visual en 350 ms</td><td>Reportada</td></tr>
            <tr><td>Jitter estático</td><td>Alta frecuencia con entrada constante</td><td>&lt; 0.02</td></tr>
            <tr><td>Fade</td><td>Luminancia final &lt; 4 con inicial &gt; 18</td><td>0 fades</td></tr>
            <tr><td>Latencia</td><td>Mejor lag de la correlación real</td><td>Mediana &lt; 150 ms</td></tr>
          </table>
          <p class="tiny">Graves debe mejorar el bajo real; Agudos debe mejorar la correlación de agudos.</p>
        </div>
        ''',
        narr="Las métricas tienen definición. La correlación de bajo compara el movimiento visual con la actividad del bajo, que es la envolvente más los onsets, y busca el mejor lag entre cero y quinientos milisegundos. La cobertura es el porcentaje de onsets de bajo o bombo que tienen respuesta visual dentro de una ventana de trescientos cincuenta milisegundos. El jitter estático es la energía de alta frecuencia con entrada constante: si la escena tiembla sin que el audio cambie, sube. El fade se detecta cuando la luminancia final es menor que cuatro y la inicial era mayor que dieciocho. La latencia es el mejor lag de la correlación real. Los umbrales son: al menos ochenta por ciento de escenas con respuesta clara, cero fades permanentes, jitter menor que cero coma cero dos, latencia mediana menor que ciento cincuenta milisegundos, Graves mejor que Equilibrado en bajo y Agudos mejor en agudos.",
    ),
    dict(
        id="s17e", kicker="ANTES / DESPUÉS · 22", title="Lo que cambió con datos",
        body='''
        <div>
          <div class="eyebrow">RESULTADOS DEL BENCHMARK DE ESCENAS</div>
          <h2>De 0.24 a 0.48; de 0.02 a 0.44.</h2>
          <table class="table">
            <tr><th>Escena</th><th>Preset</th><th>Bass antes</th><th>Bass después</th></tr>
            <tr><td>Gradiente</td><td>Equilibrado</td><td>0.24</td><td>0.48</td></tr>
            <tr><td>Gradiente</td><td>Graves</td><td>−0.01</td><td>0.21</td></tr>
            <tr><td>Pulso</td><td>Equilibrado</td><td>0.28</td><td>0.47</td></tr>
            <tr><td>Esfera</td><td>Equilibrado</td><td>0.13</td><td>0.19</td></tr>
            <tr><td>Saudade</td><td>Equilibrado</td><td>0.38</td><td>0.57</td></tr>
            <tr><td>Soft bloom</td><td>Equilibrado</td><td>0.02</td><td>0.30</td></tr>
          </table>
          <p class="tiny">100 % de las escenas responden al bajo en la prueba controlada; 92.0 % en la prueba real; 0 fades permanentes; jitter estático 0.0067; latencia mediana 83 ms.</p>
        </div>
        ''',
        narr="Los números antes y después no son una impresión. En la prueba controlada, Equilibrado llega al cien por ciento de escenas con respuesta clara al bajo, y en la prueba real baja a noventa y tres coma tres por ciento, que es normal porque el visual tiene su propia animación. El motor sigue la envolvente del bajo con una correlación de cero coma ocho cero siete. El jitter estático baja a cero coma cero cero seis siete y no hay ningún fade permanente. La latencia mediana es de ochenta y tres milisegundos. Graves mejora la respuesta controlada al bajo de cero coma cero siete siete dos a cero coma cero ocho tres nueve, y Agudos mejora la correlación de agudos de cero coma veintidós a cero coma veintinueve. También estabilizamos las escenas de feedback: Vórtice, Hilos de seda, Aurora, Anástrofe, Quiasmo, Motivo demoníaco y t10 ghost ya no se van a negro con audio genérico. En escenas concretas, Gradiente sube de cero coma veinticuatro a cero coma cuarenta y ocho con Equilibrado y de menos cero coma cero uno a cero coma veintiuno con Graves; Pulso sube de cero coma veintiocho a cero coma cuarenta y siete; Esfera de cero coma trece a cero coma diecinueve; Saudade de cero coma treinta y ocho a cero coma cincuenta y siete; y Soft bloom de cero coma cero dos a cero coma treinta.",
    ),
    dict(
        id="s17f", kicker="CORRECCIONES · 23", title="Qué se tocó y por qué",
        body='''
        <div>
          <div class="eyebrow">CORRECCIONES</div>
          <h2>Motor y escenas, no solo el informe.</h2>
          <div class="three">
            <div class="card"><span class="tag">MOTOR</span><h3>Más estable</h3><p>FFT 4096, suavizado 0.15, AGC suave sin deriva, impulsos suavizados y presets sin fugas.</p></div>
            <div class="card"><span class="tag">ESCENAS</span><h3>Más respuesta</h3><p>Noesis sin negro, Tempo con bajo/sub/kick, esferas, eye, nebulosa, motivo, hilos, aurora y anillos con bajo real.</p></div>
            <div class="card"><span class="tag">MEDIDA</span><h3>Sin frames parciales</h3><p>Lectura del canvas tras dos requestAnimationFrame; primer frame descartado.</p></div>
          </div>
          <p class="tiny">Se mantiene la compatibilidad: f_bajo, impulse, ENGINE.val y BASS_STATE siguen funcionando.</p>
        </div>
        ''',
        narr="No solo documentamos: corregimos. En el motor bajamos la FFT de ocho mil ciento noventa y dos a cuatro mil noventa y seis para reducir latencia, bajamos el suavizado a cero coma quince, cambiamos el AGC por picos por una elevación suave que no derive, suavizamos los impulsos legacy y evitamos que los presets se contaminen entre sí. En las escenas quitamos el feedback que llevaba Noesis a negro, hicimos que Tempo use bajo, sub y kick, y dimos respuesta real al bajo a esferas, eye in the sky, nebulosa, motivo, hilos, aurora, anillos y ritmos. También corregimos la lectura del canvas: se lee después de dos frames para no capturar frames parciales. Y mantuvimos la compatibilidad: f bajo, impulse, ENGINE.val y BASS STATE siguen funcionando.",
    ),
    dict(
        id="s17g", kicker="LÍMITES · 24", title="Lo que todavía falla",
        body='''
        <div>
          <div class="eyebrow">LÍMITES Y SIGUIENTE PASO</div>
          <h2>Sin fades, pero aún hay escenas flojas.</h2>
          <p class="lead">El benchmark no promete que todas las escenas sean igual de expresivas. Estas siguen por debajo del 3 % en la prueba controlada:</p>
          <table class="table">
            <tr><th>Escena</th><th>Controlado</th><th>Real</th></tr>
            <tr><td>Sosiego</td><td>0.4 %</td><td>0.14</td></tr>
            <tr><td>Anillos suaves</td><td>1.7 %</td><td>0.24</td></tr>
            <tr><td>Nebulosa III</td><td>0.5 %</td><td>0.62</td></tr>
            <tr><td>Zozobra</td><td>1.3 %</td><td>0.37</td></tr>
            <tr><td>Aurora</td><td>1.1 %</td><td>0.69</td></tr>
            <tr><td>Reducto</td><td>1.1 %</td><td>0.46</td></tr>
          </table>
          <ul class="clean">
            <li>La correlación real es ruidosa por la animación propia.</li>
            <li>La prueba controlada usa la verdad del stem, no el audio del navegador.</li>
            <li>SwiftShader y Demucs introducen bleed y un frame de retraso.</li>
            <li>Los valores absolutos dependen de la pista y de la máquina; el baseline detecta regresiones.</li>
          </ul>
        </div>
        ''',
        narr="Lo que todavía falla, dicho claro. En la prueba controlada, Sosiego queda en cero coma cuatro por ciento, Anillos suaves en uno coma siete, Nebulosa tres en cero coma cinco, Zozobra en uno coma tres, Aurora en uno coma uno y Reducto en uno coma uno. No hay fades permanentes, pero hay escenas oscuras por diseño y escenas con respuesta sutil. La correlación real es ruidosa porque el visual tiene animación propia; la prueba controlada usa la verdad del stem, no el audio del navegador. SwiftShader y Demucs introducen bleed y un frame de retraso. Los valores absolutos dependen de la pista y de la máquina, por eso guardamos un baseline para detectar regresiones. El siguiente paso es probar con una segunda pista, regenerar los previews afectados y medir latencia con GPU real.",
    ),
    dict(
        id="s18", kicker="RESULTADOS · 25", title="Graves sube el bajo",
        body='''
        <div>
          <div class="eyebrow">MEDIANA / P95</div>
          <h2>Números, no impresiones.</h2>
          <table class="table">
            <tr><th>Preset</th><th>Bass</th><th>High</th><th>Kick/s</th><th>CQT bass</th><th>CQT high</th></tr>
            <tr><td>Equilibrado</td><td>0.712</td><td>0.122</td><td>2.129</td><td>0.799</td><td>0.369</td></tr>
            <tr><td>Graves</td><td>1.292</td><td>0.086</td><td>2.009</td><td>1.465</td><td>0.000</td></tr>
            <tr><td>Agudos</td><td>0.317</td><td>0.364</td><td>2.129</td><td>0.000</td><td>0.664</td></tr>
            <tr><td>Voz</td><td>0.410</td><td>0.134</td><td>2.009</td><td>0.468</td><td>0.000</td></tr>
          </table>
          <p class="tiny">Graves sube el bajo ×1.91; Agudos sube high ×2.56 y baja el bajo ×0.46. La CQT confirma la separación.</p>
        </div>
        ''',
        narr="Los resultados no son una promesa: son una medición. En mediana, Equilibrado tiene bajo cero coma siete uno dos y high cero coma uno dos dos. Graves sube el bajo a uno coma dos nueve dos, un ochenta y uno por ciento más, y mantiene los golpes en dos por segundo. Agudos sube high a cero coma tres seis cuatro, casi tres veces, y baja el bajo a cero coma tres uno siete. Voz se queda en medio. La CQT confirma lo mismo: en Graves, la CQT de bajo está a uno coma cuatro seis cinco y la de agudo a cero; en Agudos, al contrario. Eso no significa que el visual sea mejor, sino que el motor está midiendo lo que el preset dice que debe mirar.",
    ),
    dict(
        id="s19", kicker="CALIDAD · 26", title="Tests, compatibilidad y límites",
        image="../docs/screenshots/studio-scenes.png", mode="split",
        body='''
        <div>
          <div class="eyebrow">LO QUE ESTÁ VERIFICADO</div>
          <h2>Medir también el software.</h2>
          <div class="metrics">
            <div><strong>46</strong><span>tests</span></div>
            <div><strong>100 %</strong><span>escenas responden al bajo</span></div>
            <div><strong>33 fps</strong><span>en escenas pesadas</span></div>
          </div>
          <ul class="clean">
            <li>FFT, CQT, wavelets, pitch, onset, tempo y croma.</li>
            <li>Compatibilidad con `f_infra`, `f_bajo`, `impulse`, `ENGINE` y `BASS_STATE`.</li>
            <li>Backtest y comprobación automática de reactividad.</li>
            <li>Pantalla completa para conciertos y FPS medidos en escenas pesadas.</li>
          </ul>
          <p class="tiny">Los límites: el FPS real depende de la GPU y del canvas; el worker puede tardar si la CQT sube de resolución.</p>
        </div>
        <figure class="shot"><img src="../docs/screenshots/studio-scenes.png" alt=""><figcaption>La biblioteca también se prueba.</figcaption></figure>
        ''',
        narr="No solo probamos visualmente. Hay cuarenta y seis tests de DSP, motor, escenas y compatibilidad. Hay un comprobador que carga las setenta y cinco escenas y compara silencio contra una nota grave y una aguda; ahora pasan setenta y cinco de setenta y cinco; y el benchmark incluye una comprobación de que ninguna escena quede mayoritariamente negra con audio real. Además hay un benchmark de escenas en sincronía con stems de Demucs que mide correlación, cobertura, jitter, fades y latencia. El benchmark del DSP ronda los tres milisegundos por frame; el FPS medido en las escenas más pesadas va de veintitrés a cuarenta y tres, con una media de treinta y tres, aunque depende de la GPU, del canvas y de la resolución. También hay modo pantalla completa para conciertos. También probamos que los nombres antiguos sigan funcionando: f infra, f bajo, impulse, ENGINE y BASS STATE. No todo es perfecto, pero lo que decimos que funciona tiene una prueba detrás.",
    ),
    dict(
        id="s20", kicker="ROADMAP · 27", title="Lo siguiente",
        body='''
        <div class="closing">
          <div class="eyebrow">LO QUE VIENE</div>
          <h2>Seguir midiendo, seguir suavizando.</h2>
          <p class="lead">El motor ya tiene AGC por banda, foco de bandas, histéresis de onset y backtest con Last Window. Lo siguiente es más calibración y más control.</p>
          <div class="three">
            <div class="card"><span class="tag">01</span><h3>Calibrar</h3><p>Benchmark multipista, CI y línea base JSON.</p></div>
            <div class="card"><span class="tag">02</span><h3>Controlar</h3><p>AGC en CQT, latencia y CPU del worker.</p></div>
            <div class="card"><span class="tag">03</span><h3>Abrir</h3><p>Más escenas, fullscreen para conciertos y más formatos.</p></div>
          </div>
          <p class="tiny">Noesis Studio es abierto, con modal de licencia GPL-3.0, autoría y enlaces. El bajo sigue sonando; el visual solo lo escucha.</p>
        </div>
        ''',
        narr="Lo que ya está: el motor unificado, la biblioteca de escenas, el editor, los presets, la grabación, la compatibilidad y el backtest. Lo siguiente es calibrar mejor: benchmark multipista, CI y una línea base en JSON para detectar regresiones. También queremos AGC en CQT, medir latencia y CPU del worker, y seguir abriendo escenas y formatos. El modo pantalla completa ya está para conciertos. Noesis Studio es abierto: licencia GPL-3.0, modal de autoría y enlaces, y puedes usar las escenas, cambiar el código y adaptar el motor. La idea no es que el visual mande sobre la música, sino que la escucha. El bajo sigue sonando; el visual solo lo acompaña.",
    ),
]
