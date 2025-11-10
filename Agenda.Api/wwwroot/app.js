// API
const api = {
  async search({ nome, numero }) {
    const p = new URLSearchParams();
    if (nome) p.set('nome', nome);
    if (numero) p.set('numero', numero);
    const r = await fetch(`/api/contatos?${p.toString()}`);
    if (!r.ok) throw new Error('Falha ao pesquisar contatos');
    return r.json();
  },
  async create(payload) {
    const r = await fetch('/api/contatos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!r.ok) throw new Error('Falha ao criar contato');
    return r.json();
  },
  async update(id, payload) {
    const r = await fetch(`/api/contatos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!r.ok) throw new Error('Falha ao atualizar contato');
    return r.json();
  },
  async remove(id) {
    const r = await fetch(`/api/contatos/${id}`, { method: 'DELETE' });
    if (!r.ok) throw new Error('Falha ao excluir contato');
    return true;
  }
};

const $ = s => document.querySelector(s);
const secHome   = $('#secHome');
const secForm   = $('#secForm');
const secSearch = $('#secSearch');
const btnHomeNew    = $('#btnHomeNew');
const btnHomeSearch = $('#btnHomeSearch');
const form          = $('#formContato');
const formTitle     = $('#formTitle');
const btnSalvar     = $('#btnSalvar');
const btnCancelarForm = $('#btnCancelarForm');
const btnAddPhone   = $('#btnAddPhone');
const btnClearAll   = $('#btnClearAll');
const telefonesDiv  = $('#telefones');
const qNome          = $('#qNome');
const qNumero        = $('#qNumero');
const btnPesquisar   = $('#btnPesquisar');
const btnCancelarSearch = $('#btnCancelarSearch');
const btnLimpar      = $('#btnLimpar');
const grid           = $('#grid');

let lastQuery = { nome: '', numero: '' };
let editing   = false; // estamos editando no form?
function show(section) {
  [secHome, secForm, secSearch].forEach(s => s.classList.add('hidden'));
  section.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function digitsOnly(str) { return (str || '').replace(/\D+/g, ''); }

function maskPhone(value) {
  let v = digitsOnly(value).slice(0, 11);
  if (v.length <= 2)  return `(${v}`;
  if (v.length <= 6)  return `(${v.slice(0,2)}) ${v.slice(2)}`;
  if (v.length <= 10) return `(${v.slice(0,2)}) ${v.slice(2,6)}-${v.slice(6)}`;
  return `(${v.slice(0,2)}) ${v.slice(2,7)}-${v.slice(7)}`;
}

function phoneRow(value = '') {
  const row = document.createElement('div');
  row.className = 'phone-row';

  const input = document.createElement('input');
  input.className = 'fone';
  input.placeholder = '(DD) 99999-9999';
  input.maxLength = 16;
  input.value = maskPhone(value);
  input.addEventListener('input', () => { input.value = maskPhone(input.value); });

  const btnRemove = document.createElement('button');
  btnRemove.type = 'button';
  btnRemove.textContent = '–';
  btnRemove.title = 'Remover telefone';
  btnRemove.className = 'btn danger small';
  btnRemove.onclick = () => telefonesDiv.removeChild(row);

  row.appendChild(input);
  row.appendChild(btnRemove);
  return row;
}

function clearPhones(){ telefonesDiv.innerHTML = ''; }
function addPhone(value=''){ telefonesDiv.appendChild(phoneRow(value)); }

function resetFormToNew() {
  $('#contatoId').value = '';
  $('#nome').value = '';
  $('#idade').value = '';
  clearPhones(); addPhone('');
  formTitle.textContent = 'Novo contato';
  btnSalvar.textContent = 'Incluir contato';
  editing = false;
}

function fillFormForEdit(c) {
  $('#contatoId').value = c.id;
  $('#nome').value = c.nome;
  $('#idade').value = String(c.idade).replace(/\D+/g,'');
  clearPhones();
  (c.telefones || []).forEach(t => addPhone(t.numero));
  if ((c.telefones || []).length === 0) addPhone('');
  formTitle.textContent = 'Editar contato';
  btnSalvar.textContent = 'Salvar alterações';
  editing = true;
}

function renderGrid(items) {
  grid.innerHTML = '';
  if (!items || items.length === 0) {
    grid.innerHTML = `<tr><td colspan="4" class="muted">Nenhum contato.</td></tr>`;
    return;
  }
  for (const c of items) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${c.nome}</td>
      <td>${c.idade}</td>
      <td>${(c.telefones || []).map(t => t.numero).join(', ')}</td>
      <td class="actions">
        <button class="btn secondary small edit">Alterar</button>
        <button class="btn danger small del">Excluir</button>
      </td>`;
    tr.querySelector('.edit').onclick = () => { 
      lastQuery = { nome: qNome.value.trim(), numero: qNumero.value.trim() };
      fillFormForEdit(c);
      show(secForm);
    };
    tr.querySelector('.del').onclick = async () => {
      if (confirm(`Excluir "${c.nome}"?`)) {
        try { await api.remove(c.id); await doSearch(lastQuery); }
        catch (e) { alert(e.message); }
      }
    };
    grid.appendChild(tr);
  }
}

async function doSearch(q = null) {
  try {
    const query = q ?? { nome: qNome.value.trim(), numero: qNumero.value.trim() };
    lastQuery = query;
    qNome.value = query.nome ?? '';
    qNumero.value = query.numero ?? '';
    const items = await api.search(query);
    renderGrid(items);
  } catch (e) { alert(e.message); }
}

// Eventos
btnHomeNew.onclick    = () => { resetFormToNew(); show(secForm); };
btnHomeSearch.onclick = async () => {
  show(secSearch);
  await doSearch({ nome: '', numero: '' });
};

btnPesquisar.onclick = () => doSearch();

btnLimpar.onclick = async () => {
  qNome.value = ''; qNumero.value = '';
  await doSearch({ nome: '', numero: '' });
};

btnCancelarSearch.onclick = () => {
  show(secHome);
};

// Ações
btnAddPhone.onclick  = () => addPhone('');
btnClearAll.onclick  = () => resetFormToNew();

btnCancelarForm.onclick = () => {
  resetFormToNew();
  show(secHome);
};

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const id   = $('#contatoId').value || null;
  const nome = $('#nome').value.trim();
  const idadeStr = digitsOnly($('#idade').value);
  const idade = idadeStr ? parseInt(idadeStr, 10) : NaN;
  const telefones = [...document.querySelectorAll('.fone')]
    .map(i => i.value.trim()).filter(Boolean);

  if (!nome) { alert('Informe o nome.'); return; }
  if (!Number.isInteger(idade) || idade < 0 || idade > 150) { alert('Informe uma idade válida.'); return; }
  if (telefones.length === 0) { alert('Informe pelo menos um telefone.'); return; }
  if (telefones.some(t => !/^\(\d{2}\)\s?\d/.test(t))) {
    alert('Telefone inválido. Use DDD: (DD) 99999-9999');
    return;
  }

  const payload = { nome, idade, telefones };

  try {
    if (id) {
      await api.update(id, payload);
      show(secSearch);
      await doSearch(lastQuery);
    } else {
      await api.create(payload);
      resetFormToNew();
      show(secHome);
      alert('Contato incluído com sucesso!');
    }
  } catch (e) {
    alert(e.message);
  }
});

resetFormToNew();
show(secHome);
