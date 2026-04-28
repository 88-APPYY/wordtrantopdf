const uploadArea   = document.getElementById('uploadArea');
const fileInput    = document.getElementById('fileInput');
const fileInfo     = document.getElementById('fileInfo');
const fileName     = document.getElementById('fileName');
const removeBtn    = document.getElementById('removeBtn');
const previewArea  = document.getElementById('previewArea');
const previewContent = document.getElementById('previewContent');
const actions      = document.getElementById('actions');
const convertBtn   = document.getElementById('convertBtn');
const status       = document.getElementById('status');

let currentFile = null;
let parsedHtml  = '';

// 点击上传区域触发文件选择
uploadArea.addEventListener('click', () => fileInput.click());

// 拖拽支持
uploadArea.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', () => {
  uploadArea.classList.remove('drag-over');
});

uploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadArea.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) handleFile(file);
});

// 文件选择
fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) handleFile(fileInput.files[0]);
});

// 移除文件
removeBtn.addEventListener('click', resetState);

// 转换按钮
convertBtn.addEventListener('click', convertToPdf);

function handleFile(file) {
  if (!file.name.endsWith('.docx')) {
    showStatus('仅支持 .docx 格式文件', 'error');
    return;
  }

  currentFile = file;
  fileName.textContent = file.name;
  fileInfo.style.display = 'flex';
  uploadArea.style.display = 'none';
  showStatus('正在解析文档...', 'loading');

  const reader = new FileReader();
  reader.onload = (e) => {
    mammoth.convertToHtml({ arrayBuffer: e.target.result })
      .then((result) => {
        parsedHtml = result.value;
        previewContent.innerHTML = parsedHtml;
        previewArea.style.display = 'block';
        actions.style.display = 'block';
        showStatus('文档解析完成，可以转换了', 'success');
      })
      .catch(() => {
        showStatus('文档解析失败，请检查文件是否损坏', 'error');
      });
  };
  reader.readAsArrayBuffer(file);
}

function convertToPdf() {
  if (!parsedHtml) return;

  convertBtn.disabled = true;
  showStatus('正在生成 PDF，请稍候...', 'loading');

  // 创建一个临时容器用于渲染，保证样式正确
  const wrapper = document.createElement('div');
  wrapper.style.cssText = `
    font-family: 'SimSun', 'Arial', sans-serif;
    font-size: 14px;
    line-height: 1.8;
    color: #000;
    padding: 40px;
    width: 794px;
  `;
  wrapper.innerHTML = parsedHtml;
  document.body.appendChild(wrapper);

  const pdfName = currentFile.name.replace(/\.docx$/i, '') + '.pdf';

  const opt = {
    margin:      [10, 10, 10, 10],
    filename:    pdfName,
    image:       { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF:       { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };

  html2pdf().set(opt).from(wrapper).save()
    .then(() => {
      document.body.removeChild(wrapper);
      convertBtn.disabled = false;
      showStatus('PDF 已成功下载', 'success');
    })
    .catch(() => {
      document.body.removeChild(wrapper);
      convertBtn.disabled = false;
      showStatus('PDF 生成失败，请重试', 'error');
    });
}

function resetState() {
  currentFile = null;
  parsedHtml  = '';
  fileInput.value = '';
  fileInfo.style.display    = 'none';
  previewArea.style.display = 'none';
  actions.style.display     = 'none';
  uploadArea.style.display  = 'block';
  previewContent.innerHTML  = '';
  showStatus('', '');
}

function showStatus(msg, type) {
  status.textContent  = msg;
  status.className    = 'status ' + type;
}
