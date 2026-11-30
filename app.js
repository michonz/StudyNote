const courseUrl = new URL('./courses/it-passport/course.json', import.meta.url);
const content = document.querySelector('#content');
const navigation = document.querySelector('#lessons');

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
  const response = await fetch(new URL(path, courseUrl));
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

// The sample lessons use plain paragraphs, headings and unordered lists.
function renderLesson(markdown) {
  const body = element('article');
  let list;
  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('- ')) {
      if (!list) {
        list = element('ul');
        body.append(list);
      }
      list.append(element('li', line.slice(2)));
      continue;
    }
    list = undefined;
    if (line.startsWith('## ')) body.append(element('h2', line.slice(3)));
    else if (line && !line.startsWith('# ')) body.append(element('p', line));
  }
  return body;
}

function showResults(questions, answers, openLesson) {
  const mistakes = questions.filter((question, index) => question.answer !== answers[index]);
  show(`結果 · ${questions.length - mistakes.length} / ${questions.length} 問正解`);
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
  const controls = actions(button('教材に戻る', openLesson, mistakes.length > 0));
  if (mistakes.length) {
    controls.prepend(button('間違えた問題を復習', () => showQuiz(mistakes, openLesson, '誤答の復習')));
  }
  content.append(controls);
}

function showQuiz(questions, openLesson, title = '確認テスト') {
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
  form.append(actions(submit, button('教材に戻る', openLesson, true)));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = new FormData(form);
    const answers = questions.map((_, index) => Number(values.get(`question-${index}`)));
    showResults(questions, answers, openLesson);
  });
  content.append(form);
}

let currentOpen;

function addLesson(lesson) {
  async function open() {
    currentOpen = open;
    for (const item of navigation.children) item.removeAttribute('aria-current');
    entry.setAttribute('aria-current', 'true');
    show('教材を読み込み中…');
    try {
      const [markdown, questions] = await Promise.all([
        load(lesson.body).then(response => response.text()),
        load(lesson.questions).then(response => response.json()),
      ]);
      if (currentOpen !== open) return;
      show(lesson.title);
      content.append(renderLesson(markdown), actions(
        button('確認テストを始める', () => showQuiz(questions, open)),
      ));
    } catch (error) {
      if (currentOpen !== open) return;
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
  const [openFirst] = course.lessons.map(addLesson);
  if (openFirst) await openFirst();
  else show('準備中の教材です');
} catch (error) {
  console.error(error);
  show('単元一覧を読み込めませんでした');
  content.append(actions(button('再読み込み', () => location.reload())));
}
