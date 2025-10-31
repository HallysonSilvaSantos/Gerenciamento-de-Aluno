/* ===== Modelo ===== */
class Aluno {
  constructor(nome, idade, curso, notaFinal) {
    this.nome = String(nome || "").trim();
    this.idade = Number(idade);
    this.curso = String(curso || "").trim();
    this.notaFinal = Number(notaFinal);
  }
  isAprovado() { return this.notaFinal >= 7; }
  toString() {
    return `${this.nome} (${this.idade}) — ${this.curso}. Nota: ${this.notaFinal.toFixed(2)} — ${this.isAprovado() ? 'Aprovado' : 'Reprovado'}`;
  }
}

/* ===== Store (com persistência) ===== */
const LS_KEY = "alunos@devtech";
let alunos = [];

// carrega do localStorage
try {
  const raw = localStorage.getItem(LS_KEY);
  if (raw) {
    const arr = JSON.parse(raw);
    alunos = Array.isArray(arr) ? arr.map(a => new Aluno(a.nome, a.idade, a.curso, a.notaFinal)) : [];
  }
} catch { alunos = []; }

// salva no localStorage
const persist = () => {
  try { localStorage.setItem(LS_KEY, JSON.stringify(alunos)); } catch {}
};

/* ===== DOM ===== */
const form = document.getElementById('form-aluno');
const tabelaBody = document.querySelector('#tabela-alunos tbody');
const saidaRel = document.getElementById('saida-relatorios');
const btnCancelar = document.getElementById('btn-cancelar');
const editIndexInput = document.getElementById('editIndex');
const btnSalvar = document.getElementById('btn-salvar');

/* ===== Helpers UI (com fallback) ===== */
const toast = (msg) => {
  if (typeof window.showToast === 'function') return window.showToast(msg);
  // fallback elegante
  alert(msg);
};

const markError = (input, message) => {
  if (typeof window.setFieldError === 'function') return window.setFieldError(input, message);
};
const clearError = (input) => {
  if (typeof window.clearFieldError === 'function') return window.clearFieldError(input);
};

const validateForm = (formEl) => {
  if (typeof window.validateRequired === 'function') {
    return window.validateRequired(formEl);
  }
  // fallback simples
  const { nome, idade, curso, notaFinal } = getFormData();
  return !!(nome && idade && curso && notaFinal);
};

/* ===== Form data ===== */
const getFormData = () => {
  const nomeEl = document.getElementById('nome');
  const idadeEl = document.getElementById('idade');
  const cursoEl = document.getElementById('curso');
  const notaEl = document.getElementById('notaFinal');

  // limpar marcações antigas
  [nomeEl, idadeEl, cursoEl, notaEl].forEach(clearError);

  const nome = nomeEl.value.trim();
  const idade = idadeEl.value;
  const curso = cursoEl.value;
  const notaFinal = notaEl.value;

  // marca erros (quando helpers existem)
  if (!nome) markError(nomeEl, 'Obrigatório');
  if (!idade) markError(idadeEl, 'Obrigatório');
  if (!curso) markError(cursoEl, 'Selecione um curso');
  if (!notaFinal) markError(notaEl, 'Obrigatório');

  return { nome, idade, curso, notaFinal };
};

const resetForm = () => {
  form.reset();
  editIndexInput.value = -1;
  btnSalvar.textContent = 'Cadastrar';
  btnCancelar.hidden = true;
};

/* ===== Render da tabela ===== */
const renderTabela = () => {
  tabelaBody.innerHTML = '';
  alunos.forEach((aluno, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td>${aluno.nome}</td>
      <td>${aluno.idade}</td>
      <td>${aluno.curso}</td>
      <td>${Number.isFinite(aluno.notaFinal) ? aluno.notaFinal.toFixed(2) : '-'}</td>
      <td>${aluno.isAprovado() ? 'Sim' : 'Não'}</td>
      <td>
        <div class="actions">
          <button class="btn btn-primary btn-editar" data-index="${idx}" aria-label="Editar ${aluno.nome}">Editar</button>
          <button class="btn btn-danger btn-excluir" data-index="${idx}" aria-label="Excluir ${aluno.nome}">Excluir</button>
        </div>
      </td>
    `;
    tabelaBody.appendChild(tr);
  });
};

/* ===== Eventos ===== */
form.addEventListener('submit', (e) => {
  e.preventDefault();

  if (!validateForm(form)) {
    toast('Preencha os campos obrigatórios');
    return;
  }

  const { nome, idade, curso, notaFinal } = getFormData();
  const editIndex = Number(editIndexInput.value);

  if (editIndex >= 0) {
    alunos[editIndex] = new Aluno(nome, idade, curso, notaFinal);
    persist();
    renderTabela();
    resetForm();
    toast('Aluno atualizado com sucesso');
  } else {
    alunos.push(new Aluno(nome, idade, curso, notaFinal));
    persist();
    renderTabela();
    resetForm();
    toast('Aluno cadastrado com sucesso');
  }
});

btnCancelar.addEventListener('click', () => {
  resetForm();
  toast('Edição cancelada');
});

tabelaBody.addEventListener('click', (e) => {
  const btn = e.target;
  if (!(btn instanceof HTMLElement)) return;
  const index = Number(btn.dataset.index);
  if (!Number.isInteger(index)) return;

  if (btn.classList.contains('btn-editar')) {
    const a = alunos[index];
    document.getElementById('nome').value = a.nome;
    document.getElementById('idade').value = a.idade;
    document.getElementById('curso').value = a.curso;
    document.getElementById('notaFinal').value = a.notaFinal;
    editIndexInput.value = index;
    btnSalvar.textContent = 'Salvar alterações';
    btnCancelar.hidden = false;
    toast(`Editando: ${a.nome}`);
  }

  if (btn.classList.contains('btn-excluir')) {
    const a = alunos[index];
    if (confirm(`Excluir "${a.nome}"?`)) {
      alunos.splice(index, 1);
      persist();
      renderTabela();
      toast(`Aluno excluído: ${a.nome}`);
    }
  }
});

/* ===== Relatórios ===== */
const saida = (texto) => { saidaRel.textContent = texto; };

document.getElementById('rel-aprovados').addEventListener('click', () => {
  const aprovados = alunos.filter(a => a.isAprovado());
  saida(aprovados.length ? aprovados.map(a => a.toString()).join('\n') : 'Nenhum aprovado.');
});

document.getElementById('rel-media-notas').addEventListener('click', () => {
  if (!alunos.length) return saida('Sem dados.');
  const media = alunos.reduce((acc, a) => acc + a.notaFinal, 0) / alunos.length;
  saida(`Média das notas: ${media.toFixed(2)}`);
});

document.getElementById('rel-media-idades').addEventListener('click', () => {
  if (!alunos.length) return saida('Sem dados.');
  const media = alunos.reduce((acc, a) => acc + a.idade, 0) / alunos.length;
  saida(`Média das idades: ${media.toFixed(2)}`);
});

document.getElementById('rel-ordem-nomes').addEventListener('click', () => {
  const nomes = alunos.map(a => a.nome).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  saida(nomes.length ? nomes.join('\n') : 'Sem dados.');
});

document.getElementById('rel-qtd-por-curso').addEventListener('click', () => {
  const contagem = alunos.reduce((acc, a) => {
    acc[a.curso] = (acc[a.curso] || 0) + 1;
    return acc;
  }, {});
  const linhas = Object.entries(contagem)
    .sort(([c1],[c2]) => c1.localeCompare(c2, 'pt-BR'))
    .map(([curso, qtd]) => `${curso}: ${qtd}`);
  saida(linhas.length ? linhas.join('\n') : 'Sem dados.');
});

/* ===== Boot ===== */
renderTabela();