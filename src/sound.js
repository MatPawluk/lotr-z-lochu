window.gameSound = (() => {
  let context, noise;
  return function gameSound(key) {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!context || context.state === 'closed') {
        context = new Audio();
        window.gameAudio = context;
        noise = context.createBuffer(1, Math.ceil(context.sampleRate * .5), context.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      const ctx = context;
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      const start = ctx.currentTime + .008;

      // Tonal strikes and filtered paper, metal or air share a short attack.
      function hit(kind, from, to, length, volume, delay = 0) {
        const t = start + delay, end = t + length;
        const gain = ctx.createGain();
        const air = kind === 'air';
        const source = air ? ctx.createBufferSource() : ctx.createOscillator();
        const voice = air ? ctx.createBiquadFilter() : source;
        if (air) {
          source.buffer = noise;
          voice.type = 'bandpass';
          voice.Q.value = .8;
          source.connect(voice);
        } else voice.type = kind;
        voice.frequency.setValueAtTime(from, t);
        voice.frequency.exponentialRampToValueAtTime(to, end);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(volume, t + (air ? .014 : .004));
        gain.gain.exponentialRampToValueAtTime(.0001, end);
        voice.connect(gain).connect(ctx.destination);
        source.start(t);
        source.stop(end + .005);
      }
      switch (key) {
        case 'open':
          hit('air', 2200, 650, .09, .04);
          hit('triangle', 410, 260, .065, .027);
          break;
        case 'deal':
          [0, .058, .114].forEach((t, i) => hit('air', 850 + i * 230, 3600, .135, .068, t));
          hit('sine', 175, 95, .115, .043, .137);
          break;
        case 'equip':
          hit('air', 980, 5200, .24, .075);
          hit('triangle', 930, 938, .32, .032, .077);
          hit('sine', 2210, 2180, .22, .012, .08);
          break;
        case 'slash':
          hit('air', 4500, 310, .27, .105);
          hit('triangle', 780, 165, .16, .026);
          hit('sine', 158, 66, .18, .068, .09);
          break;
        case 'punch':
          hit('air', 1020, 210, .12, .095);
          hit('triangle', 210, 57, .19, .092);
          break;
        case 'heal':
          hit('sine', 320, 680, .15, .051);
          hit('sine', 540, 980, .19, .04, .068);
          hit('sine', 1046, 1050, .35, .02, .15);
          break;
        case 'flee':
          [0, .12, .215].forEach((t, i) => {
            hit('air', 740, 330, .14, .065 / (i + 1), t);
            hit('sine', 170, 80, .115, .057 / (i + 1), t);
          });
          break;
        case 'win':
          [392, 588, 784, 988].forEach((f, i) => hit('sine', f, f, .68, .035, i * .063));
          break;
        case 'lose':
          hit('air', 640, 135, .46, .072);
          hit('triangle', 155, 56, .71, .065);
          hit('sine', 231, 82, .64, .034, .04);
          break;
      }
    } catch { /* Audio is optional. */ }
  };
})();
