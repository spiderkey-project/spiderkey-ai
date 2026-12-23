
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    const json = (data, status = 200) =>
      Response.json(data, { status, headers: cors });

    try {
      const url = new URL(request.url);

      if (url.pathname === "/api/prompt" && request.method === "POST") {
        const { description, type } = await request.json();

        if (!description?.trim()) {
          return json({ error: "Deskripsi masih kosong." }, 400);
        }

        const result = await env.AI.run(
          "@cf/meta/llama-3.1-8b-instruct",
          {
            messages: [
              {
                role: "system",
                content: "Kamu adalah Spiderkey AI, ahli prompt foto dan video profesional. Buat prompt detail, realistis, terstruktur, dalam Bahasa Indonesia. Pertahankan identitas foto referensi jika diminta. Jangan menambahkan perubahan yang tidak diminta."
              },
              {
                role: "user",
                content: "Buat prompt " + type + " berdasarkan instruksi berikut:\n" + description
              }
            ]
          }
        );

        return json({ result: result.response });
      }

      if (url.pathname === "/api/image" && request.method === "POST") {
        const { prompt } = await request.json();

        if (!prompt?.trim()) {
          return json({ error: "Prompt gambar masih kosong." }, 400);
        }

        const result = await env.AI.run(
          "@cf/black-forest-labs/flux-1-schnell",
          { prompt }
        );

        return json({
          image: "data:image/jpeg;base64," + result.image
        });
      }

      if (url.pathname === "/api/status") {
        return json({
          app: "Spiderkey AI",
          status: "online",
          features: ["AI Prompt", "AI Image"]
        });
      }

      return new Response(page, {
        headers: {
          "Content-Type": "text/html;charset=UTF-8",
          ...cors
        }
      });

    } catch (error) {
      return json({
        error: "Terjadi kesalahan: " + error.message
      }, 500);
    }
  }
};

const page = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#10101b">
<title>Spiderkey AI</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#10101b;color:#f5f5fa;font-family:Arial,sans-serif}
header{text-align:center;padding:25px;background:#191929;border-bottom:1px solid #34344b}
.logo{font-size:29px;font-weight:900;color:#f18b50}
header p{font-size:11px;color:#aaa}
main{max-width:650px;margin:auto;padding:18px}
h2{font-size:21px}
.sub{color:#aaa;font-size:13px;line-height:1.6}
.card{background:#202035;padding:16px;border:1px solid #41415a;border-radius:14px;margin:16px 0}
label{display:block;margin:15px 0 8px;font-size:13px}
textarea,select,input{width:100%;padding:13px;border:1px solid #41415a;border-radius:10px;background:#151526;color:white;font-size:14px}
textarea{min-height:125px;resize:vertical}
button{border:0;border-radius:10px;padding:14px;font-weight:bold;cursor:pointer}
.primary{width:100%;background:#ed824b;color:white;margin-top:15px}
.secondary{background:#303047;color:white}
button:disabled{opacity:.5}
.output{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;font-size:14px}
.resultImage{width:100%;border-radius:12px;margin-top:15px}
.tabs{display:flex;gap:8px;flex-wrap:wrap}
.tabs button{background:#303047;color:white}
.tabs button.active{background:#ed824b}
.status{color:#a6e6b5;font-size:12px}
footer{text-align:center;padding:25px;color:#777;font-size:11px}
</style>
</head>
<body>
<header>
<div class="logo">SPIDERKEY AI</div>
<p>YOUR PERSONAL AI CREATIVE STUDIO</p>
<div class="status">● AI STUDIO</div>
</header>
<main>
<h2>Creative Studio</h2>
<p class="sub">Satu tempat untuk membuat prompt dan menghasilkan karya AI.</p>

<div class="card">
<strong>AI GENERATOR</strong>
<div class="tabs" style="margin-top:14px">
<button class="active" onclick="showTab('prompt',this)">Prompt</button>
<button onclick="showTab('image',this)">Generate Image</button>
<button disabled>Photo Edit</button>
<button disabled>Video</button>
</div>
</div>

<section id="prompt">
<div class="card">
<strong>AI Prompt Generator</strong>
<label>Jenis karya</label>
<select id="kind">
<option>Foto realistis</option>
<option>Video cinematic</option>
<option>Edit foto</option>
<option>Edit video</option>
</select>
<label>Deskripsikan imajinasimu</label>
<textarea id="description" placeholder="Contoh: selfie candid seorang wanita di kamar, angle kamera dari atas, kualitas foto Android..."></textarea>
<button class="primary" onclick="makePrompt(this)">GENERATE PROMPT</button>
</div>
<div class="card">
<strong>HASIL PROMPT</strong>
<div id="promptResult" class="output">Hasil prompt akan muncul di sini.</div>
<button class="secondary" onclick="copyText('promptResult')">SALIN PROMPT</button>
</div>
</section>

<section id="image" hidden>
<div class="card">
<strong>AI IMAGE GENERATOR</strong>
<label>Masukkan prompt gambar</label>
<textarea id="imagePrompt" placeholder="Describe the image you want to create..."></textarea>
<button class="primary" onclick="makeImage(this)">GENERATE IMAGE</button>
<div id="imageResult"></div>
</div>
</section>

<div class="card">
<strong>COMING NEXT</strong>
<p class="sub">Photo Analyzer · Reference Image Editing · AI Video Generator · Download Studio</p>
</div>
</main>
<footer>SPIDERKEY AI · CREATE YOUR IMAGINATION</footer>

<script>
function showTab(id,btn){
document.getElementById('prompt').hidden=id!=='prompt';
document.getElementById('image').hidden=id!=='image';
document.querySelectorAll('.tabs button').forEach(b=>b.classList.remove('active'));
btn.classList.add('active');
}

async function makePrompt(btn){
const description=document.getElementById('description').value;
const type=document.getElementById('kind').value;
if(!description.trim()){alert('Isi deskripsi terlebih dahulu.');return;}
btn.disabled=true;btn.textContent='SEDANG MEMBUAT...';
const out=document.getElementById('promptResult');
out.textContent='Spiderkey AI sedang bekerja...';
try{
const r=await fetch('/api/prompt',{
method:'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({description,type})
});
const data=await r.json();
if(!r.ok)throw new Error(data.error);
out.textContent=data.result||'Tidak ada hasil.';
}catch(e){out.textContent='Gagal: '+e.message;}
btn.disabled=false;btn.textContent='GENERATE PROMPT';
}

async function makeImage(btn){
const prompt=document.getElementById('imagePrompt').value;
if(!prompt.trim()){alert('Masukkan prompt gambar.');return;}
btn.disabled=true;btn.textContent='SEDANG MENGHASILKAN...';
const out=document.getElementById('imageResult');
out.textContent='Membuat gambar...';
try{
const r=await fetch('/api/image',{
method:'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({prompt})
});
const data=await r.json();
if(!r.ok)throw new Error(data.error);
out.innerHTML='';
const img=document.createElement('img');
img.src=data.image;
img.className='resultImage';
img.alt='Hasil gambar Spiderkey AI';
out.appendChild(img);
const a=document.createElement('a');
a.href=data.image;
a.download='spiderkey-image.jpg';
a.textContent='Download gambar';
a.style.display='block';
a.style.color='#f18b50';
a.style.marginTop='15px';
out.appendChild(a);
}catch(e){out.textContent='Gagal: '+e.message;}
btn.disabled=false;btn.textContent='GENERATE IMAGE';
}

function copyText(id){
const text=document.getElementById(id).textContent;
if(navigator.clipboard){
navigator.clipboard.writeText(text).then(()=>alert('Berhasil disalin!'));
}else{alert('Browser tidak mendukung salin otomatis.');}
}
</script>
</body>
</html>`;
};
