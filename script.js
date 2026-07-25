(() => {
  const chatLog = document.getElementById("chat-log");
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");
  const typingIndicator = document.getElementById("typing-indicator");
  const promptChips = document.getElementById("prompt-chips");
  const sendButton = chatForm.querySelector(".chat-input-line__send");

  let isWaitingForBot = false;

  function appendMessage(role, text) {
    const li = document.createElement("li");
    li.className = `msg msg--${role}`;

    const prefix = document.createElement("span");
    prefix.className = "msg__prefix";
    prefix.textContent = role === "user" ? "you>" : "bot>";

    const body = document.createElement("span");
    body.className = "msg__text";
    body.textContent = text;

    li.append(prefix, body);
    chatLog.append(li);
    scrollChatToBottom();
  }

  function scrollChatToBottom() {
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function setTypingIndicator(visible) {
    typingIndicator.hidden = !visible;
    scrollChatToBottom();
  }

  function setFormDisabled(disabled) {
    chatInput.disabled = disabled;
    sendButton.disabled = disabled;
    if (!disabled) {
      chatInput.focus();
    }
  }

  const REQUEST_TIMEOUT_MS = 25_000;

  /**
   * Input: `message` (string) — the raw trimmed text the user sent.
   * Output: a Promise<string> resolving to the bot's reply text.
   * Throws on network failure, timeout, or a non-OK response so the
   * caller's catch block can render an error message in the chat log.
   */
  async function sendMessageToBot(message) {
    let res;
    try {
      res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      if (err.name === "TimeoutError") {
        throw new Error("request timed out, try again");
      }
      throw err;
    }

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || `request failed (${res.status})`);
    }

    const data = await res.json();
    if (!data.text) {
      throw new Error("empty response from server");
    }
    return data.text;
  }

  chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const text = chatInput.value.trim();
    if (!text || isWaitingForBot) {
      return;
    }

    appendMessage("user", text);
    chatInput.value = "";
    promptChips.hidden = true;

    isWaitingForBot = true;
    setFormDisabled(true);
    setTypingIndicator(true);

    try {
      const reply = await sendMessageToBot(text);
      appendMessage("bot", reply);
    } catch (err) {
      appendMessage("bot", `meow... something went wrong. (${err.message})`);
    } finally {
      setTypingIndicator(false);
      setFormDisabled(false);
      isWaitingForBot = false;
    }
  });

  promptChips.querySelectorAll(".prompt-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      chatInput.value = chip.dataset.prompt;
      chatInput.focus();
    });
  });

  if (window.innerWidth > 640) {
    chatInput.focus();
  }
})();
