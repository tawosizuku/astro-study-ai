// 設定ページ: Gemini APIキーの確認・削除、Claude Code連携の自動検知・再チェック
// どちらも学習画面(study.js)と同じlocalStorageキー（geminiKey / useClaude）を見ているので、
// ここで変えると次に学習画面を開いたときにそのまま反映される

const renderGeminiKey = () => {
  const saved = localStorage.getItem('geminiKey') || '';
  $('settings-gemini-key').value = saved;
  $('gemini-key-status').textContent = saved ? '保存済みのキーがあります。' : 'まだキーが保存されていません。';
};

const setupGeminiSection = () => {
  renderGeminiKey();
  $('settings-gemini-key').addEventListener('change', () => {
    localStorage.setItem('geminiKey', $('settings-gemini-key').value);
    $('gemini-key-status').textContent = '保存しました。';
  });
  $('gemini-key-toggle').addEventListener('click', () => {
    const input = $('settings-gemini-key');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    $('gemini-key-toggle').textContent = show ? '隠す' : '表示';
  });
  $('gemini-key-clear').addEventListener('click', () => {
    localStorage.removeItem('geminiKey');
    renderGeminiKey();
    $('gemini-key-status').textContent = '削除しました。';
  });
};

const renderClaudeStatus = (status) => {
  const info = describeClaudeStatus(status);
  const box = $('claude-status');
  box.className = `claude-status claude-status--${info.ok ? 'ok' : 'err'}`;
  $('claude-status-text').textContent = info.text;
  box.hidden = !!info.hidden;

  // 採点AIの2択: Claude Code が使えないときは選べないようにする。保存済みの設定は書き換えない
  const claudeRadio = $('settings-ai-claude');
  claudeRadio.disabled = !info.ok;
  $('settings-ai-claude-note').textContent = info.ok
    ? 'このPCの Claude Code で採点します。'
    : 'このPCの Claude Code にログインすると選べます（下の欄）。';
  if (!info.ok && claudeRadio.checked) $('settings-ai-gemini').checked = true;
};

// 案内のボタン（インストール・ログイン）から進めて、使えるようになった瞬間に呼ばれる。
// ログインのボタンを押した時点で Claude を使いたいのははっきりしているので、採点AIの2択も
// 自動でオンにして保存する。以前はチェックが空のまま残り、採点が Gemini のまま（キーが無ければ提出で止まる）だった（2026-11-23）
const onClaudeSetupProgress = (next) => {
  renderClaudeStatus(next);
  if (!next.available) return;
  $('settings-ai-claude').checked = true;
  try { localStorage.setItem('useClaude', '1'); } catch { /* ignore */ }
};

const setupClaudeSection = async () => {
  let useClaude = false;
  try { useClaude = localStorage.getItem('useClaude') === '1'; } catch { /* ignore */ }
  $(useClaude ? 'settings-ai-claude' : 'settings-ai-gemini').checked = true;
  document.querySelectorAll('input[name="settings-ai"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      try { localStorage.setItem('useClaude', $('settings-ai-claude').checked ? '1' : ''); } catch { /* ignore */ }
    });
  });

  let guide = null;
  const check = async () => {
    $('claude-status').className = 'claude-status claude-status--pending';
    $('claude-status-text').textContent = '確認中…';
    const status = await fetchClaudeStatus();
    renderClaudeStatus(status);
    if (guide) guide.update(status);
    else guide = mountClaudeSetupGuide($('claude-setup-guide'), status, onClaudeSetupProgress);
  };
  // 「再チェック」ボタンは外した（案内のボタンからなら3秒おきに自動で確かめる。ページを読み込み直しても同じ・2026-11-23）
  await check();
};

window.onAuthReady = () => {
  setupGeminiSection();
  setupClaudeSection();
};
