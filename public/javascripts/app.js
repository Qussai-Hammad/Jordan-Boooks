// Show validation messages instead of submitting an invalid form.
for (const form of document.querySelectorAll('.needs-validation')) {
  form.addEventListener('submit', (event) => {
    if (!form.checkValidity()) {
      event.preventDefault();
      form.querySelector(':invalid:not(fieldset)').focus();
    }
    form.classList.add('was-validated');
  });
}

// Ask before anything that cannot be undone.
for (const form of document.querySelectorAll('[data-confirm]')) {
  form.addEventListener('submit', (event) => {
    if (!window.confirm(form.dataset.confirm)) event.preventDefault();
  });
}

// A cover picture that cannot load gives way to the printed cover beneath it.
function watchCover(img) {
  const update = () => {
    img.hidden = img.complete && img.naturalWidth === 0;
  };
  img.addEventListener('error', update);
  img.addEventListener('load', update);
  update();
}
document.querySelectorAll('[data-cover]').forEach(watchCover);

// Preview the cover while a book is being added or edited.
const preview = document.querySelector('#cover-preview .cover');
if (preview) {
  const field = (id) => document.getElementById(id);
  const show = () => {
    preview.querySelector('b').textContent = field('name').value || 'Title';
    preview.querySelector('i').textContent = field('author').value || 'Author';
  };
  field('name').addEventListener('input', show);
  field('author').addEventListener('input', show);
  field('image').addEventListener('change', () => {
    preview.querySelector('img')?.remove();
    if (!field('image').value || !field('image').checkValidity()) return;
    const img = new Image();
    img.alt = '';
    img.src = field('image').value;
    watchCover(img);
    preview.append(img);
  });
  show();
}
