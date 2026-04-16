const canvas = document.getElementById("simCanvas");
const ctx = canvas.getContext("2d");

canvas.width = 900;
canvas.height = 600;

let image = new Image();

let cameras = [];
let currentCamera = null;

let selectedCamera = null;
let dragging = false;
let rotating = false;

let optimized = false;

let range = 150;
let fov = 90;

let coveragePercent = 0;

document.getElementById("rangeSlider").oninput = e=>{
range = Number(e.target.value);
drawScene();
};

document.getElementById("fovSlider").oninput = e=>{
fov = Number(e.target.value);
drawScene();
};


// ---------- UPLOAD ----------

function uploadImage(){

let fileInput = document.getElementById("imageUpload");

let formData = new FormData();
formData.append("image", fileInput.files[0]);

fetch("/upload",{
method:"POST",
body:formData
})
.then(res=>res.json())
.then(data=>{
image.src = data.image;
image.onload = function(){
drawScene();
}
})

}


// ---------- MOUSE EVENTS ----------

// LEFT CLICK
canvas.addEventListener("mousedown",function(e){

if(e.button !== 0) return;

let rect = canvas.getBoundingClientRect();
let x = e.clientX - rect.left;
let y = e.clientY - rect.top;

selectedCamera = null;

// check existing camera
for(let cam of cameras){
let dx = x - cam.x;
let dy = y - cam.y;

if(Math.sqrt(dx*dx + dy*dy) < 10){

selectedCamera = cam;

if(e.shiftKey){
rotating = true;
}else{
dragging = true;
}

return;
}
}

// create new camera
currentCamera = {
x:Number(x),
y:Number(y),
angle:0
};

cameras.push(currentCamera);
optimized = false;

});

// RIGHT CLICK DELETE
canvas.addEventListener("contextmenu",function(e){

e.preventDefault();

let rect = canvas.getBoundingClientRect();
let x = e.clientX - rect.left;
let y = e.clientY - rect.top;

for(let i=0;i<cameras.length;i++){

let cam = cameras[i];

let dx = x - cam.x;
let dy = y - cam.y;

if(Math.sqrt(dx*dx + dy*dy) < 10){

cameras.splice(i,1);

selectedCamera = null;
drawScene();

return;
}

}

});

canvas.addEventListener("mousemove",function(e){

let rect = canvas.getBoundingClientRect();
let x = e.clientX - rect.left;
let y = e.clientY - rect.top;

// drag
if(dragging && selectedCamera){
selectedCamera.x = x;
selectedCamera.y = y;
drawScene();
return;
}

// rotate selected
if(rotating && selectedCamera){

let dx = x - selectedCamera.x;
let dy = y - selectedCamera.y;

selectedCamera.angle = Math.atan2(dy,dx);
drawScene();
return;
}

// rotate new camera
if(currentCamera){
let dx = x-currentCamera.x;
let dy = y-currentCamera.y;
currentCamera.angle = Math.atan2(dy,dx);
drawScene();
}

});

canvas.addEventListener("mouseup",function(){
currentCamera = null;
dragging = false;
rotating = false;
});


// ---------- DRAW ----------

function drawScene(){

ctx.fillStyle = "#0f172a";
ctx.fillRect(0,0,canvas.width,canvas.height);

if(image.src){
ctx.drawImage(image,0,0,canvas.width,canvas.height);
}

if(optimized){
drawHeatmap();
}

cameras.forEach((cam,index)=>{
drawCamera(cam,index);
});

drawStats();

}


// ---------- CAMERA DRAW ----------

function drawCamera(cam,index){

// highlight selected
if(cam === selectedCamera){
ctx.beginPath();
ctx.arc(cam.x,cam.y,14,0,Math.PI*2);
ctx.fillStyle="rgba(255,255,0,0.25)";
ctx.fill();
}

// base
ctx.beginPath();
ctx.arc(cam.x,cam.y,8,0,Math.PI*2);
ctx.fillStyle = optimized ? "#3b82f6" : "#ef4444";
ctx.fill();

// emoji
ctx.font = "14px Arial";
ctx.textAlign = "center";
ctx.fillStyle = "white";
ctx.fillText("🎥", cam.x, cam.y+4);

// number
ctx.fillStyle = "#ffffff";
ctx.font = "12px Arial";
ctx.fillText(index+1, cam.x, cam.y - 14);

// FOV
let start = cam.angle - (fov*Math.PI/180)/2;
let end = cam.angle + (fov*Math.PI/180)/2;

ctx.fillStyle = "rgba(34,197,94,0.25)";

ctx.beginPath();
ctx.moveTo(cam.x,cam.y);
ctx.arc(cam.x,cam.y,range,start,end);
ctx.closePath();
ctx.fill();

}


// ---------- HEATMAP ----------

function drawHeatmap(){

let step = 25;

let covered = 0;
let total = 0;

for(let y=0;y<canvas.height;y+=step){
for(let x=0;x<canvas.width;x+=step){

total++;

let isCovered = false;

for(let cam of cameras){

let dx = x - cam.x;
let dy = y - cam.y;

let dist = Math.sqrt(dx*dx + dy*dy);
if(dist > range) continue;

let angle = Math.atan2(dy,dx);
let diff = Math.abs(angle - cam.angle);

if(diff <= (fov*Math.PI/180)/2){
isCovered = true;
break;
}
}

if(isCovered){
covered++;
ctx.fillStyle="rgba(34,197,94,0.12)";
ctx.fillRect(x,y,step,step);
}

}
}

coveragePercent = Math.round((covered/total)*100);

}


// ---------- STATS ----------

function drawStats(){

ctx.fillStyle="#ffffff";
ctx.font="15px Arial";

ctx.fillText("Cameras: "+cameras.length,15,25);

if(optimized){
ctx.fillText("Status: Optimized",15,45);
ctx.fillText("Coverage: "+coveragePercent+"%",15,65);
}else{
ctx.fillText("Status: Candidate Mode",15,45);
}

}


// ---------- OPTIMIZE ----------

document.getElementById("optimizeBtn").onclick = function(){

if(cameras.length === 0){
alert("Please place cameras first.");
return;
}

fetch("/optimize",{

method:"POST",

headers:{
"Content-Type":"application/json"
},

body:JSON.stringify({
cameras:cameras,
width:canvas.width,
height:canvas.height,
range:range,
fov:fov,
target:Number(document.getElementById("coverageSlider").value)
})

})
.then(res=>res.json())
.then(data=>{

cameras = data.map(cam=>({
x:Number(cam.x),
y:Number(cam.y),
angle:Number(cam.angle)
}));

optimized = true;
selectedCamera = null;

drawScene();

alert("Optimization complete.\nSelected cameras: "+cameras.length);

})

}


// ---------- RESET ----------

function resetCameras(){

cameras = [];
optimized = false;
coveragePercent = 0;
selectedCamera = null;

drawScene();

}


// ---------- DOWNLOAD ----------

function downloadResult(){

let link = document.createElement("a");
link.download="cctv_result.png";
link.href = canvas.toDataURL();
link.click();

}