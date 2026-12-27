(() => {
    const el = document.createElement('div'); el.className = 'card';
    el.innerHTML = `<h2>YouTube</h2>
<label>Google Client ID<input id="cid" placeholder="xxxx.apps.googleusercontent.com"></label>
<button id="add">Connect a channel</button>
<label>Channel<select id="ch"></select></label>
<label>Language<select id="lang"><option>English</option><option>Hindi</option><option>Telugu</option><option>Tamil</option></select></label>
<button id="draft">Draft title and description</button>
<label>Title<input id="yt" maxlength="100"></label>
<label>Description<textarea id="yd" rows="7"></textarea></label>
<label>Tags (comma separated)<input id="yg"></label>
<label>Visibility<select id="vis"><option value="private">Private</option><option value="unlisted">Unlisted</option><option value="public">Public</option></select></label>
<label><input type="checkbox" id="ok" style="width:auto"> I have the rights to this audio and artwork</label>
<button id="post">Post newest saved video</button><p id="ym" role="status"></p>`;
    $('out').append(el);
    const say = m => $('ym').textContent = m, load = () => JSON.parse(localStorage.getItem('channels') || '[]');
    $('cid').value = localStorage.getItem('cid') || '';
    $('cid').onchange = () => localStorage.setItem('cid', $('cid').value.trim());
    function render() { $('ch').replaceChildren(...load().map(c => new Option(c.name, c.id))); pick() }
    async function pick() {
        window.channelLogo = null; const c = load().find(c => c.id === $('ch').value); if (!c) return;
        try { const b = await (await fetch(c.pic)).blob(), i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); window.channelLogo = i } catch (e) { say('Could not load the channel picture. Upload a logo instead.') }
    }
    $('ch').onchange = pick; render();
    function token() {
        return new Promise((ok, no) => {
            if (!window.google) return no(Error('Google sign-in has not loaded yet.'));
            if (!$('cid').value.trim()) return no(Error('Paste your Client ID first.'));
            google.accounts.oauth2.initTokenClient({
                client_id: $('cid').value.trim(), prompt: 'select_account',
                scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly',
                callback: r => r.access_token ? ok(r.access_token) : no(Error(r.error)), error_callback: e => no(Error(e.type))
            }).requestAccessToken()
        })
    }
    async function mine(t) {
        const r = await (await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', { headers: { Authorization: 'Bearer ' + t } })).json();
        if (!r.items) throw Error(r.error?.message || 'No YouTube channel found.'); const i = r.items[0]; return { id: i.id, name: i.snippet.title, pic: i.snippet.thumbnails.medium.url }
    }
    $('add').onclick = async () => { try { const c = await mine(await token()); localStorage.setItem('channels', JSON.stringify([...load().filter(x => x.id !== c.id), c])); render(); $('ch').value = c.id; pick(); say('Connected ' + c.name) } catch (e) { say(e.message) } };
    const words = {
        English: ['Ringtone', 'Use it as your ringtone or alarm.', 'Like and subscribe for more.'],
        Hindi: ['रिंगटोन', 'इसे अपनी रिंगटोन या अलार्म बनाएं।', 'और वीडियो के लिए लाइक और सब्सक्राइब करें।'],
        Telugu: ['రింగ్‌టోన్', 'దీన్ని మీ రింగ్‌టోన్ లేదా అలారంగా వాడండి.', 'మరిన్నింటి కోసం లైక్, సబ్‌స్క్రైబ్ చేయండి.'],
        Tamil: ['ரிங்டோன்', 'இதை உங்கள் ரிங்டோன் அல்லது அலாரமாக பயன்படுத்துங்கள்.', 'மேலும் பார்க்க லைக் செய்து சப்ஸ்கிரைப் செய்யுங்கள்.']
    };
    $('draft').onclick = () => {
        const n = $('t1').value.trim(); if (!n) return say('Type a title in the video settings first.');
        const [r, a, b] = words[$('lang').value], c = $('ch').selectedOptions[0]?.text || '';
        $('yt').value = [n + ' ' + r, c].filter(Boolean).join(' | ').slice(0, 100);
        $('yd').value = `${n} ${r}\n\n${a}\n${b}\n${c}`; $('yg').value = [n, n + ' ringtone', 'ringtone', 'bgm', c].filter(Boolean).join(', ')
    };
    $('post').onclick = async () => {
        if (!$('ok').checked) return say('Tick the rights box first.');
        if (!$('yt').value.trim()) return say('Add a title first.');
        $('post').disabled = true;
        try {
            const t = await token(), c = await mine(t);
            if (c.id !== $('ch').value) throw Error('You picked ' + c.name + ', not the selected channel.');
            const v = (await db('readonly', s => s.getAll())).filter(v => v.expires > Date.now()).pop();
            if (!v) throw Error('Create a video first.');
            say('Uploading ' + v.name + ' to ' + c.name + '…');
            const r = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
                method: 'POST',
                headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' },
                body: JSON.stringify({ snippet: { title: $('yt').value, description: $('yd').value, tags: $('yg').value.split(',').map(s => s.trim()).filter(Boolean), categoryId: '10' }, status: { privacyStatus: $('vis').value, selfDeclaredMadeForKids: false } })
            });
            if (!r.ok) throw Error((await r.json()).error.message);
            const u = await fetch(r.headers.get('Location'), { method: 'PUT', body: v.blob }), j = await u.json();
            if (!u.ok) throw Error(j.error.message);
            say('Uploaded: https://youtu.be/' + j.id)
        } catch (e) { say(e.message) }
        $('post').disabled = false
    };
})();
