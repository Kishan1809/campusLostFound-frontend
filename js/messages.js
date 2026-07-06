/* Messages screen: load conversations from backend and list them. */

(function() {
  const API = window.API;
  //const API = window.API || (window.BASE_URL ? window.BASE_URL.replace('/api','/api') : 'https://campuslostfound-backend-hnq3.onrender.com');

  const listContainer = document.querySelector('.messages-list') || document.querySelector('.messages-list-wrap');

  function createConversationCard(conv) {
    const card = document.createElement('div');
    card.className = 'conversation-card';

    const left = document.createElement('div');
    left.className = 'conversation-left';
    left.textContent = (conv.otherParticipantName || 'User').slice(0,2).toUpperCase();

    const middle = document.createElement('div');
    middle.className = 'conversation-middle';

    const title = document.createElement('div');
    title.className = 'conversation-title';
    title.textContent = conv.reportTitle || 'Conversation';

    const last = document.createElement('div');
    last.className = 'last-message';
    last.textContent = conv.lastMessage ? conv.lastMessage.text : 'No messages yet';

    middle.appendChild(title);
    middle.appendChild(last);

    card.appendChild(left);
    card.appendChild(middle);

    card.addEventListener('click', () => {
      // Navigate to existing chat via reportId to reuse current chat loading logic
      if (conv.reportId) {
        window.location.href = `chat.html?reportId=${encodeURIComponent(conv.reportId)}`;
      } else if (conv.conversationId) {
        window.location.href = `chat.html?conversationId=${encodeURIComponent(conv.conversationId)}`;
      }
    });

    return card;
  }

  async function loadConversations() {
    if (!listContainer) return;
    listContainer.innerHTML = '';

    const token = localStorage.getItem('token');
    if (!token) {
      listContainer.innerHTML = '<div class="empty-state"><h3>Please login to view messages</h3></div>';
      return;
    }

    try {
      const resp = await fetch(`${API}/chat/conversations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.message || 'Failed to load conversations');

      const convs = Array.isArray(data.conversations) ? data.conversations : [];

      if (!convs.length) {
        listContainer.innerHTML = '<div class="empty-state"><h3>No conversations yet</h3></div>';
        return;
      }

      // Only list conversations that are tied to a report (reportId present).
      const filtered = convs.filter((c) => c && (c.reportId || c.reportId === 0));

      filtered.forEach((c) => {
        const convData = {
          conversationId: c.conversationId,
          reportId: c.reportId,
          reportTitle: c.reportTitle || 'Conversation',
          lastMessage: c.lastMessage,
          otherParticipantId: c.otherParticipantId,
          otherParticipantName: c.otherParticipantName || (c.lastMessage && c.lastMessage.sender && c.lastMessage.sender.fullName) || 'User'
        };

        const card = createConversationCard(convData);
        listContainer.appendChild(card);
      });

    } catch (err) {
      console.error('[messages] failed', err);
      listContainer.innerHTML = '<div class="empty-state"><h3>Unable to load conversations</h3></div>';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    loadConversations();
  });

})();


