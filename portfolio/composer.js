import { esc, ic, escapeClose } from './complab.js';
import { initVoicePill } from './voice.js';

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const CODE_EXT = /\.(?:txt|md|html?|css|scss|[cm]?js|jsx|tsx?|json|svg|vue|svelte|py)$/i;
const CODE_LIMIT = 12000;

export function sidebarComposer(id, placeholder) {
  return `<form class="sidebar-composer" id="${id}-form">
    <div class="composer-chips" aria-label="Composer context" hidden></div>
    <textarea id="${id}-text" rows="2" maxlength="600" aria-label="Message" placeholder="${esc(placeholder)}"></textarea>
    <p class="composer-status" role="status" hidden></p>
    <div class="composer-toolbar">
      <button type="button" class="composer-plus" aria-label="Add context" title="Add context" aria-expanded="false" aria-controls="${id}-context">${ic('add')}</button>
      <div class="composer-actions">
        <button type="button" class="voice-pill" aria-label="Dictate message" aria-pressed="false" title="Dictate message">
          <span class="voice-display" aria-hidden="true">
            <span class="voice-time">0:00</span>
            <span class="voice-wave"><i></i><i></i><i></i><i></i><i></i></span>
          </span>
          ${ic('mic')}
          <span class="voice-end" aria-hidden="true">End</span>
        </button>
        <button type="submit" class="composer-submit" aria-label="Send" disabled>${ic('arrow_upward')}</button>
      </div>
    </div>
    <div class="composer-context" id="${id}-context" aria-label="Add context" hidden></div>
    <input type="file" accept="${IMAGE_TYPES.join(',')},.txt,.md,.html,.css,.scss,.js,.mjs,.cjs,.jsx,.ts,.tsx,.json,.svg,.vue,.svelte,.py" multiple hidden />
  </form>`;
}

async function imageAttachment(file) {
  if (file.size > 12_000_000) throw new Error('Choose an image under 12 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = Object.assign(document.createElement('canvas'), {
      width: Math.max(1, Math.round(bitmap.width * ratio)),
      height: Math.max(1, Math.round(bitmap.height * ratio)),
    });
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const [format, data] = canvas.toDataURL('image/webp', .82).split(',');
    if (!data || data.length > 1_350_000) throw new Error('That image is too large after resizing.');
    return { name: file.name || 'Pasted image', type: format.slice(5, -7), data };
  } finally { bitmap.close(); }
}

const menuRow = (action, glyph, label, arrow = '') =>
  `<button type="button" data-context="${action}"${arrow ? ' aria-expanded="false"' : ''}>${ic(glyph)}<span>${label}</span>${arrow}</button>`;

export function initSidebarComposer(form, { components, recent, preview, onSubmit, onBuild, targetOnly = false }) {
  const find = (selector) => form.querySelector(selector);
  const input = find('textarea'), plus = find('.composer-plus'), send = find('.composer-submit');
  const menu = find('.composer-context'), files = find('[type=file]');
  const chips = find('.composer-chips'), status = find('.composer-status');
  const images = [], code = [], selected = [];
  const picker = document.createElement('section');
  picker.className = 'composer-picker';
  picker.id = `${form.id}-picker`;
  picker.dataset.owner = form.id;
  picker.hidden = true;
  document.body.append(picker);
  const branches = '[data-context="recent"], [data-context="library"]';
  let pickerTrigger = null, hideTimer = 0;
  let reading = false, draftVersion = 0, targetName = '';
  const context = () => ({ images: [...images], code: [...code], components: [...selected] });
  const getDraft = () => ({ text: input.value, ...context() });

  function announce(text = '') {
    status.textContent = text;
    status.hidden = !text;
  }
  function syncSend() { send.disabled = reading || voice.active || !input.value.trim(); }
  const voice = initVoicePill(find('.voice-pill'), {
    announce,
    onChange: syncSend,
    onUnavailable: () => input.focus(),
    onTranscript(transcript) {
      const draft = input.value.trimEnd();
      const message = draft ? `${draft} ${transcript}` : transcript;
      input.value = message.slice(0, input.maxLength);
      syncSend();
      announce(message.length > input.maxLength ? 'Message limit reached. Edit your draft before sending.' : 'Dictation added to your draft.');
    },
  });
  function chip(group, value, label, glyph, image = '') {
    return `<span class="composer-chip">${image ? `<img src="${image}" alt="" />` : ic(glyph)}
      <span title="${esc(label)}">${esc(label)}</span>
      <button type="button" data-remove="${group}" data-value="${value}" aria-label="Remove ${esc(label)}">${ic('remove')}</button>
    </span>`;
  }
  function renderChips() {
    const target = targetName ? `<span class="composer-chip composer-target" title="Editing ${esc(targetName)}">${ic('check_circle')}<span>${esc(targetName)}</span></span>` : '';
    chips.innerHTML = target + images.map((image, i) => chip('image', i, image.name, 'image', `data:${image.type};base64,${image.data}`)).join('')
      + code.map((item, i) => chip('code', i, item.name, 'code')).join('')
      + selected.map((id) => chip('component', id, components.find((c) => c.id === id).name, 'widgets')).join('');
    chips.hidden = !chips.childElementCount;
  }
  function closeMenu(restoreFocus = false) {
    hidePicker();
    if (menu.hidden) return;
    menu.hidden = true;
    plus.setAttribute('aria-expanded', 'false');
    if (restoreFocus) plus.focus();
  }
  function showMain() {
    menu.innerHTML =
      menuRow('files', 'attach_file', 'Add images and files')
      + menuRow('code', 'code', 'Paste code')
      + '<hr>'
      + menuRow('recent', 'history', 'Recent components', ic('chevron_right'))
      + menuRow('library', 'widgets', 'Interactive components', ic('chevron_right'))
      + menuRow('build', 'add_box', 'Build a component');
    menu.hidden = false;
    plus.setAttribute('aria-expanded', 'true');
    menu.querySelectorAll(branches).forEach((button) => button.setAttribute('aria-controls', picker.id));
    menu.querySelector('button').focus();
  }
  function clearPreviews() {
    picker.querySelectorAll('.cc-stage').forEach((stage) => { stage._xh?.destroy(); stage._rpo?.destroy(); stage._fdl?.destroy(); stage._kit?.destroy(); });
  }
  function hidePicker(restoreFocus = false) {
    clearTimeout(hideTimer);
    if (!pickerTrigger) return;
    const trigger = pickerTrigger;
    pickerTrigger = null;
    trigger.setAttribute('aria-expanded', 'false');
    picker.hidden = true;
    clearPreviews();
    picker.replaceChildren();
    if (restoreFocus) trigger.focus();
  }
  function placePicker() {
    if (!pickerTrigger) return;
    const r = menu.getBoundingClientRect(), anchor = pickerTrigger.getBoundingClientRect();
    if (anchor.bottom <= 0 || anchor.top >= innerHeight) { hidePicker(); return; }
    const w = picker.offsetWidth, h = picker.offsetHeight, gap = 6, inset = 8;
    let left = r.right + gap, top = anchor.top - 6;
    if (left + w > innerWidth - inset) {
      if (r.left >= w + gap + inset) left = r.left - w - gap;
      else { left = r.left; top = r.top >= h + gap + inset ? r.top - h - gap : r.bottom + gap; }
    }
    picker.style.left = `${Math.max(inset, Math.min(left, innerWidth - w - inset))}px`;
    picker.style.top = `${Math.max(inset, Math.min(top, innerHeight - h - inset))}px`;
  }
  function showPicker(trigger, focus = false) {
    clearTimeout(hideTimer);
    if (trigger === pickerTrigger) {
      if (focus) picker.querySelector('input').focus();
      return;
    }
    hidePicker();
    pickerTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');
    const action = trigger.dataset.context;
    const list = action === 'recent' ? recent() : components;
    const label = action === 'recent' ? 'Recent components' : 'Interactive components';
    picker.setAttribute('aria-label', label);
    picker.innerHTML = `<div class="composer-picker-head"><b>${label}</b>
      <button type="button" class="close-with-esc" data-close-picker aria-label="Close component picker" aria-keyshortcuts="Escape">${escapeClose}</button></div>
      <input type="search" aria-label="Find components" placeholder="Find components…" />
      ${targetOnly ? '<p>Choose a component to edit.</p>' : ''}
      <div class="composer-options"></div>`;
    picker.hidden = false;
    const search = picker.querySelector('input');
    const options = picker.querySelector('.composer-options');
    function render() {
      const query = search.value.trim().toLowerCase();
      const matches = list.filter((c) => `${c.name} ${c.category}`.toLowerCase().includes(query));
      clearPreviews();
      options.innerHTML = matches.map((c) => `<div class="composer-option">
        <div class="cc-stage" data-thumb="${c.id}" aria-hidden="true"></div>
        <button type="button" data-reference="${c.id}" aria-pressed="${selected.includes(c.id)}"><span>${esc(c.name)}</span>${selected.includes(c.id) ? ic('check') : ''}</button>
      </div>`).join('')
        || `<p>${list.length ? 'No matching components.' : 'Component conversations will appear here.'}</p>`;
      options.querySelectorAll('[data-thumb]').forEach((stage) => preview(stage, stage.dataset.thumb));
      placePicker();
    }
    search.addEventListener('input', render);
    render();
    if (focus) search.focus();
  }
  function schedulePickerClose() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!pickerTrigger?.matches(':hover') && !picker.matches(':hover') && !picker.contains(document.activeElement)) hidePicker();
    }, 220);
  }
  picker.addEventListener('pointerenter', () => clearTimeout(hideTimer));
  picker.addEventListener('pointerleave', schedulePickerClose);
  menu.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch') return;
    const trigger = event.target.closest(branches);
    if (trigger) showPicker(trigger);
    else if (!picker.contains(document.activeElement)) schedulePickerClose();
  });
  menu.addEventListener('pointerleave', schedulePickerClose);
  menu.addEventListener('scroll', placePicker);
  const page = form.closest('#fullpage');
  page?.addEventListener('scroll', placePicker, { passive: true });
  addEventListener('resize', placePicker);
  const observer = new ResizeObserver(placePicker);
  observer.observe(form.closest('.glass-pop') || form);
  picker.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-picker]')) { hidePicker(true); return; }
    const button = event.target.closest('[data-reference]');
    if (!button) return;
    const id = button.dataset.reference;
    const index = selected.indexOf(id);
    if (index >= 0) selected.splice(index, 1);
    else {
      if (targetOnly) selected.length = 0;
      selected.push(id);
    }
    renderChips();
    closeMenu();
    input.focus();
  });
  function addCode(text, name) {
    if (!text.trim()) return false;
    if (text.length > CODE_LIMIT) throw new Error('Code attachments can contain up to 12,000 characters.');
    if (code.length >= 3) throw new Error('You can attach up to three code snippets.');
    code.push({ name, text });
    renderChips();
    return true;
  }
  async function addFiles(list) {
    if (reading) return;
    const version = draftVersion;
    reading = true;
    syncSend();
    announce();
    const errors = [];
    try {
      for (const file of list) {
        try {
          if (IMAGE_TYPES.includes(file.type)) {
            if (images.length >= 2) throw new Error('You can attach up to two images.');
            const image = await imageAttachment(file);
            if (version !== draftVersion) return;
            images.push(image);
          } else if (CODE_EXT.test(file.name)) {
            if (file.size > CODE_LIMIT * 4) throw new Error('That code file is too large.');
            const text = await file.text();
            if (version !== draftVersion) return;
            addCode(text, file.name);
          } else throw new Error('Choose a PNG, JPEG, WebP, GIF, or text code file.');
        } catch (error) {
          if (version !== draftVersion) return;
          errors.push(error.message || 'Could not read that attachment.');
        }
      }
      renderChips();
      announce([...new Set(errors)].join(' '));
    } finally {
      if (version === draftVersion) { reading = false; syncSend(); }
    }
  }

  plus.addEventListener('click', () => menu.hidden ? showMain() : closeMenu(true));
  menu.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    switch (button.dataset.context) {
      case 'back': hidePicker(); showMain(); break;
      case 'files': closeMenu(true); files.click(); break;
      case 'recent': case 'library': showPicker(button, true); break;
      case 'build': closeMenu(); onBuild(getDraft()); break;
      case 'code': {
        hidePicker();
        menu.innerHTML = `${menuRow('back', 'arrow_back', 'Paste code')}
          <textarea rows="5" maxlength="${CODE_LIMIT}" aria-label="Code snippet" placeholder="Paste your code here…"></textarea>
          <button type="button" class="composer-add-code" data-context="attach-code">${ic('add')}<span>Attach code</span></button>`;
        menu.querySelector('textarea').focus();
        break;
      }
      case 'attach-code':
        try {
          if (addCode(menu.querySelector('textarea').value, 'Code snippet')) {
            announce();
            closeMenu();
            input.focus();
          }
        } catch (error) { announce(error.message); }
        break;
    }
  });
  chips.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;
    const { remove, value } = button.dataset;
    if (remove === 'component') selected.splice(selected.indexOf(value), 1);
    else (remove === 'image' ? images : code).splice(+value, 1);
    announce();
    renderChips();
    input.focus();
  });
  files.addEventListener('change', () => {
    const list = [...files.files];
    files.value = '';
    addFiles(list);
  });
  input.addEventListener('paste', (event) => {
    if (!event.clipboardData.files.length) return;
    event.preventDefault();
    addFiles([...event.clipboardData.files]);
  });
  form.addEventListener('dragover', (event) => {
    if (![...event.dataTransfer.types].some((type) => type === 'Files' || type === 'text/plain')) return;
    event.preventDefault();
    form.classList.add('drag-over');
  });
  form.addEventListener('dragleave', (event) => {
    if (!form.contains(event.relatedTarget)) form.classList.remove('drag-over');
  });
  form.addEventListener('drop', (event) => {
    event.preventDefault();
    form.classList.remove('drag-over');
    const dropped = [...event.dataTransfer.files];
    if (dropped.length) addFiles(dropped);
    else {
      try { if (addCode(event.dataTransfer.getData('text/plain'), 'Dropped code')) announce(); }
      catch (error) { announce(error.message); }
    }
  });
  function onOutsidePointer(event) {
    if (!menu.contains(event.target) && !picker.contains(event.target) && !plus.contains(event.target)) closeMenu();
  }
  document.addEventListener('pointerdown', onOutsidePointer);
  function onFocusOut(event) {
    if (event.relatedTarget && !form.contains(event.relatedTarget) && !picker.contains(event.relatedTarget)) closeMenu();
  }
  form.addEventListener('focusout', onFocusOut);
  picker.addEventListener('focusout', onFocusOut);
  picker.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { event.stopPropagation(); event.preventDefault(); hidePicker(true); }
  });
  form.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && voice.active) {
      event.stopPropagation();
      event.preventDefault();
      voice.cancel('Dictation canceled.');
    } else if (event.key === 'Escape' && !menu.hidden) {
      event.stopPropagation();
      event.preventDefault();
      if (pickerTrigger) hidePicker(true);
      else closeMenu(true);
    } else if (event.target === input && event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  input.addEventListener('input', syncSend);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || reading || voice.active) return;
    const message = onSubmit(text, context());
    if (message) { announce(message); return; }
    announce();
    closeMenu();
    input.value = '';
    images.length = code.length = selected.length = 0;
    renderChips();
    syncSend();
  });
  return {
    close() {
      voice.cancel();
      closeMenu();
    },
    getDraft,
    setTarget(name, placeholder) {
      targetName = name;
      input.placeholder = placeholder;
      renderChips();
    },
    setDraft(draft = { text: '', images: [], code: [], components: [] }) {
      voice.cancel();
      draftVersion++;
      reading = false;
      input.value = draft.text;
      images.splice(0, images.length, ...draft.images);
      code.splice(0, code.length, ...draft.code);
      selected.splice(0, selected.length, ...draft.components);
      announce();
      renderChips();
      syncSend();
    },
    destroy() {
      voice.cancel();
      closeMenu();
      draftVersion++;
      observer.disconnect();
      removeEventListener('resize', placePicker);
      page?.removeEventListener('scroll', placePicker);
      document.removeEventListener('pointerdown', onOutsidePointer);
      picker.remove();
    },
  };
}
