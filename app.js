import { readAttempts, saveAttempt } from './history.js';

const courseUrl = new URL('./courses/it-passport/course.json', import.meta.url);
const content = document.querySelector('#content');
const navigation = document.querySelector('#lessons');
let pendingSave;

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, action, secondary = false) {
  const node = element('button', label);
  node.type = 'button';
  if (secondary) node.className = 'secondary';
  node.addEventListener('click', action);
  return node;
}

function show(title) {
  const heading = element('h1', title);
  heading.id = 'view-title';
  heading.tabIndex = -1;
  content.replaceChildren(heading);
  heading.focus();
}

function actions(...buttons) {
  const row = element('div');
  row.className = 'actions';
  row.append(...buttons);
  return row;
}

async function load(path) {
  const response = await fetch(new URL(path, courseUrl), { cache: 'no-cache' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

function tableCells(line) {
  return line.slice(1, -1).split('|').map(cell => cell.trim());
}

function renderLesson(markdown) {
  const body = element('article');
  const lines = markdown.split(/\r?\n/).map(line => line.trim());
  let list;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (line.startsWith('- ')) {
      if (!list) {
        list = element('ul');
        body.append(list);
      }
      list.append(element('li', line.slice(2)));
      continue;
    }
    list = undefined;
    if (/^\|.+\|$/.test(line) && /^\|(?:\s*-{3,}\s*\|)+$/.test(lines[index + 1])) {
      const table = element('table');
      const header = table.createTHead().insertRow();
      const columns = tableCells(line);
      for (const column of columns) {
        const cell = element('th', column);
        cell.scope = 'col';
        header.append(cell);
      }
      const rows = table.createTBody();
      index++;
      while (/^\|.+\|$/.test(lines[index + 1])) {
        const row = rows.insertRow();
        const cells = tableCells(lines[++index]);
        columns.forEach((_, column) => {
          row.insertCell().textContent = cells[column] ?? '';
        });
      }
      body.append(table);
    } else if (line.startsWith('## ')) body.append(element('h2', line.slice(3)));
    else if (line && !line.startsWith('# ')) body.append(element('p', line));
  }
  return body;
}

function showResults(questions, answers, unit, title) {
  const mistakes = questions.filter((question, index) => question.answer !== answers[index]);
  const correctCount = questions.length - mistakes.length;
  show(`結果 · ${correctCount} / ${questions.length} 問正解`);
  const status = element('p', '学習履歴に保存中…');
  status.setAttribute('role', 'status');
  content.append(status);
  pendingSave = saveAttempt({
    courseId: unit.courseId,
    lessonId: unit.id,
    lessonTitle: unit.title,
    completedAt: new Date().toISOString(),
    kind: title,
    correctCount,
    total: questions.length,
    missedQuestionIds: mistakes.map(question => question.id),
  }).then(() => {
    status.textContent = '学習履歴に保存しました。';
  }).catch(error => {
    console.error(error);
    status.textContent = '学習履歴に保存できませんでした。';
  });
  questions.forEach((question, index) => {
    const result = element('section');
    result.className = 'result';
    const correct = question.answer === answers[index];
    result.append(element('h2', `${index + 1}. ${question.prompt}`));
    result.append(element('p', `${correct ? '正解' : '不正解'} · あなたの回答：${question.choices[answers[index]].text}`));
    const explanations = element('ul');
    question.choices.forEach((choice, choiceIndex) => {
      explanations.append(element('li', `${choiceIndex === question.answer ? '【正解】' : ''}${choice.text} — ${choice.explanation}`));
    });
    result.append(explanations);
    content.append(result);
  });
  const controls = actions(button('教材に戻る', unit.open, mistakes.length > 0));
  if (mistakes.length) {
    controls.prepend(button('間違えた問題を復習', () => showQuiz(mistakes, unit, '誤答の復習')));
  }
  content.append(controls);
}

function showQuiz(questions, unit, title = '確認テスト') {
  show(title);
  const form = element('form');
  questions.forEach((question, index) => {
    const group = element('fieldset');
    group.append(element('legend', `${index + 1}. ${question.prompt}`));
    question.choices.forEach((choice, choiceIndex) => {
      const radio = element('input');
      radio.type = 'radio';
      radio.name = `question-${index}`;
      radio.value = String(choiceIndex);
      radio.required = true;
      const label = element('label');
      label.append(radio, element('span', choice.text));
      group.append(label);
    });
    form.append(group);
  });
  const submit = element('button', '採点する');
  submit.type = 'submit';
  form.append(actions(submit, button('教材に戻る', unit.open, true)));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = new FormData(form);
    const answers = questions.map((_, index) => Number(values.get(`question-${index}`)));
    showResults(questions, answers, unit, title);
  }, { once: true });
  content.append(form);
}

let currentView;

function select(entry, title) {
  for (const item of navigation.children) item.removeAttribute('aria-current');
  entry.setAttribute('aria-current', 'true');
  show(title);
  currentView = Symbol();
  return currentView;
}

async function showHistory(courseId, entry) {
  const view = select(entry, '学習履歴');
  const status = element('p', '学習履歴を読み込み中…');
  status.setAttribute('role', 'status');
  content.append(status);
  try {
    await pendingSave;
    const attempts = (await readAttempts()).filter(attempt => attempt.courseId === courseId);
    if (currentView !== view) return;
    if (!attempts.length) {
      status.textContent = 'まだ履歴がありません。確認テストを採点すると、ここに記録されます。';
      return;
    }
    status.remove();
    const dateFormat = new Intl.DateTimeFormat('ja-JP', { dateStyle: 'medium', timeStyle: 'short' });
    const list = element('ul');
    list.className = 'history-list';
    for (const attempt of attempts) {
      const item = element('li');
      const date = element('time', dateFormat.format(new Date(attempt.completedAt)));
      date.dateTime = attempt.completedAt;
      item.append(
        element('strong', attempt.lessonTitle),
        element('span', `${attempt.kind} · ${attempt.correctCount} / ${attempt.total} 問正解`),
        date,
      );
      list.append(item);
    }
    content.append(list);
  } catch (error) {
    console.error(error);
    if (currentView === view) status.textContent = '学習履歴を読み込めませんでした。';
  }
}

function addLesson(lesson, courseId) {
  const unit = { id: lesson.id, title: lesson.title, courseId, open };
  async function open() {
    const view = select(entry, '教材を読み込み中…');
    try {
      const [markdown, questions] = await Promise.all([
        load(lesson.body).then(response => response.text()),
        load(lesson.questions).then(response => response.json()),
      ]);
      if (currentView !== view) return;
      show(lesson.title);
      content.append(renderLesson(markdown), actions(
        button('確認テストを始める', () => showQuiz(questions, unit)),
      ));
    } catch (error) {
      if (currentView !== view) return;
      console.error(error);
      show('教材を読み込めませんでした');
      content.append(actions(button('再読み込み', open)));
    }
  }
  const entry = button(lesson.title, open);
  navigation.append(entry);
  return open;
}

try {
  const course = await (await load(courseUrl)).json();
  document.querySelector('#course-title').textContent = course.title;
  const [openFirst] = course.lessons.map(lesson => addLesson(lesson, course.id));
  const historyEntry = button('学習履歴', () => showHistory(course.id, historyEntry));
  navigation.append(historyEntry);
  if (openFirst) await openFirst();
  else show('準備中の教材です');
} catch (error) {
  console.error(error);
  show('単元一覧を読み込めませんでした');
  content.append(actions(button('再読み込み', () => location.reload())));
}
