/* Chat page JS */
(() => {
  const backBtn = document.querySelector('.chat-back');

  const state = {
    conversation: null,
    messages: [],
    report: null,
    reportId: null,
  };

  function renderEmptyStateIfNeeded() {
    const messagesEl = document.getElementById('chatMessages');
    if (!messagesEl) return;
    messagesEl.innerHTML = '';

    const hasExisting = Array.isArray(state.messages) && state.messages.length > 0;
    if (!hasExisting) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'chat-empty-state';
      emptyEl.textContent = 'Start the conversation about this item.';
      messagesEl.appendChild(emptyEl);
    }
  }

  function renderMessages() {
    const messagesEl = document.getElementById('chatMessages');
    if (!messagesEl) return;
    messagesEl.innerHTML = '';

    if (!Array.isArray(state.messages) || state.messages.length === 0) {
      renderEmptyStateIfNeeded();
      return;
    }

    for (const msg of state.messages) {
      const row = document.createElement('div');
      row.className = 'chat-bubble-row';

      const isOutgoing = Boolean(msg?.senderIsMe);
      row.classList.add(isOutgoing ? 'outgoing' : 'incoming');

      const bubble = document.createElement('div');
      bubble.className = 'chat-bubble';
      bubble.classList.add(isOutgoing ? 'outgoing' : 'incoming');
      bubble.textContent = safeText(msg?.text);

      row.appendChild(bubble);
      messagesEl.appendChild(row);
    }
  }

  function attachComposerHandlers() {
    const input = document.getElementById('chatMessageInput');
    const sendBtn = document.getElementById('chatSendButton');

    if (!input || !sendBtn) return;

    async function send() {
      const text = safeText(input.value).trim();
      if (!text) return;

      input.value = '';

      state.messages = state.messages || [];

      try {
        const saved = await sendMessageViaBackend(text);

        // saved matches backend contract: {_id, sender, text, createdAt}
          // Normalize the saved message to the same shape used when loading from backend
          const normalizedSaved = {
            id: saved?._id || saved?.id,
            _id: saved?._id || saved?.id,
            sender: saved?.sender,
            text: saved?.text,
            createdAt: saved?.createdAt,
            senderIsMe: true,
          };

          state.messages = state.messages || [];
          state.messages.push(normalizedSaved);
        renderMessages();
      } catch (e) {
        console.error('[chat] Failed to send message:', e);
      }

    }

    sendBtn.addEventListener('click', send);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        void send();
      }
    });
  }


  async function sendMessageViaBackend(text) {
    const token = localStorage.getItem('token');
    if (!token) return;

    const conversationId = state.conversationId || state.conversation?._id || state.conversation?.id;
    if (!conversationId) return;

    const resp = await fetch(`${API}/chat/${encodeURIComponent(conversationId)}/message`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text }),
    });

    const data = await resp.json();


    if (!resp.ok) {
      throw new Error(data?.message || 'Failed to send message');
    }

    return data.message;
  }



  function safeText(v) {
    return String(v ?? '');
  }

  function getReportIdFromLocation() {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('reportId');
    } catch {
      return null;
    }
  }

  function getConversationIdFromLocation() {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('conversationId');
    } catch {
      return null;
    }
  }


  async function loadReportDetails(reportId, token) {

    const resp = await fetch(`${API}/items/${encodeURIComponent(reportId)}`);
    const data = await resp.json();
    if (!resp.ok || !data?.success) {
      throw new Error(data?.message || 'Failed to load report');
    }
    return data.item;
  }

  function applyHeader(ownerName, reportTitle) {
    const ownerNameEl = document.querySelector('.chat-user-name');
    const chatAvatarEl = document.querySelector('.chat-avatar');
    const chatMain = document.querySelector('.chat-main');

    const safeOwnerName = ownerName || 'Unknown';

    // Overwrite hardcoded “Guest User” when backend data exists.
    if (ownerNameEl) ownerNameEl.textContent = safeOwnerName;

    if (chatAvatarEl) {
      const initials = getInitialsFromFullName(safeOwnerName);
      chatAvatarEl.textContent = initials;
    }

    // Keep existing UI; only add a title element if the main container exists.
    if (chatMain && reportTitle) {
      let titleEl = chatMain.querySelector('.chat-report-title');
      if (!titleEl) {
        titleEl = document.createElement('div');
        titleEl.className = 'chat-report-title';
        chatMain.prepend(titleEl);
      }
      titleEl.textContent = reportTitle;
    }
  }


  function getInitialsFromFullName(fullName) {
    const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'GU';
    const first = parts[0][0] || '';
    const last = parts.length > 1 ? (parts[parts.length - 1][0] || '') : '';
    return (first + last).toUpperCase() || 'GU';
  }

  function navigateBack() {
    if (document.referrer && document.referrer !== window.location.href) {
      // If we have a previous page, go there deterministically.
      window.location.href = document.referrer;
      return;
    }
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = 'home.html';
    }
  }


  function attachHandlers() {
    if (backBtn) backBtn.addEventListener('click', navigateBack);
  }

  async function main() {
    state.reportId = getReportIdFromLocation();

    const conversationIdFromQuery = getConversationIdFromLocation();
    if (!state.reportId && conversationIdFromQuery) {
      // Backend currently only supports loading conversations by reportId.
      // Keep UI stable but show empty state (composer will also not send without report-based load).
      state.conversationId = conversationIdFromQuery;
    }


    if (!state.reportId) {

      attachHandlers();
      attachComposerHandlers();
      return;
    }


    const token = localStorage.getItem('token');
    if (!token) {
      console.warn('No token found; chat requires login');
      renderMessages();
      attachComposerHandlers();
      attachHandlers();
      return;
    }

    try {
      await loadConversationAndMessages(state.reportId, token);
    } catch (e) {
      // ignore
    }


    renderMessages();
    attachComposerHandlers();
    attachHandlers();
  }




  async function loadConversationAndMessages(reportId, token) {
    const resp = await fetch(`${API}/chat/${encodeURIComponent(reportId)}`, {
      method: 'GET',

      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    let data;
    try {
      data = await resp.json();
    } catch (e) {
      console.error('[chat] GET parse error:', e);
      throw e;
    }



    if (!resp.ok) {
      throw new Error(data?.message || 'Failed to load conversation');
    }

    state.conversation = data.conversationId ? { id: data.conversationId } : null;
    state.conversationId = data.conversationId;

    applyHeader(data.ownerName, data?.report?.title);

    const myUserId = getLoggedInUserIdFromToken(token);

    state.messages = Array.isArray(data.messages)
      ? data.messages.map((m) => {
          const senderId = m?.sender?._id ? String(m.sender._id) : String(m?.sender);
          const normalized = {
            id: m._id,
            sender: senderId,
            text: m.text,
            createdAt: m.createdAt,
            senderIsMe: Boolean(myUserId) ? String(senderId) === String(myUserId) : false,
          };

          return normalized;
        })
      : [];
  }


  function getLoggedInUserIdFromToken(token) {
    try {
      const payloadB64 = token.split('.')[1];
      const payloadJson = atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/'));
      const payload = JSON.parse(decodeURIComponent(escape(payloadJson)));
      return payload?.id || payload?._id;
    } catch {
      return null;
    }
  }



  main();
})();



