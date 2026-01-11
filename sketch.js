/* p5.js — Buoyant drawing
   Touch or drag to draw. Particles rise as if buoyant in water.
*/

let particles = [];
let bubbles = [];
// Performance tuning
const MAX_PARTICLES = 550; // cap particle count
const MAX_BUBBLES = 80;    // cap bubbles
let clearBtn;

function setup(){
  createCanvas(windowWidth, windowHeight);
  background(6,18,26);
  clearBtn = document.getElementById('clearBtn');
  if(clearBtn) clearBtn.addEventListener('click', ()=>{ particles = []; bubbles = []; background(6,18,26); });
  noStroke();
}

function windowResized(){
  resizeCanvas(windowWidth, windowHeight);
  background(6,18,26);
}

function draw(){
  // subtle motion-blur background
  noStroke();
  fill(6,18,26, 26);
  rect(0,0,width,height);

  // ambient flow lines (very subtle)
  for(let i = 0; i < particles.length; i++){
    let p = particles[i];
    p.update();
    p.draw();
  }

  // bubbles
  for(let i = bubbles.length-1; i>=0; i--){
    let b = bubbles[i];
    b.update();
    b.draw();
    if(b.isDead()) bubbles.splice(i,1);
  }

  // remove dead particles
  for(let i = particles.length-1; i>=0; i--){
    if(particles[i].isDead()) particles.splice(i,1);
  }

  // no idle text (clean visual)
}

function touchStarted(){
  addParticle(mouseX, mouseY, true);
  return false; // prevent default scrolling
}

function touchMoved(){
  addParticle(mouseX, mouseY);
  // sometimes spawn tiny bubbles near the stroke
  if(random() < 0.03){
    if(bubbles.length < MAX_BUBBLES) bubbles.push(new Bubble(mouseX + random(-8,8), mouseY + random(-8,8)));
  }
  return false;
}

function mouseDragged(){
  addParticle(mouseX, mouseY);
}

function mousePressed(){
  addParticle(mouseX, mouseY, true);
}

function addParticle(x,y,first=false){
  // color and size vary with speed of cursor
  let sz = random(8, 22);
  let col = color(120 + random(60), 200 + random(40), 210 + random(40), 220);
  if(particles.length < MAX_PARTICLES){
    particles.push(new Particle(x, y, sz, col));
  } else {
    // recycle oldest particle to avoid GC churn
    let p = particles.shift();
    p.reset(x, y, sz, col);
    particles.push(p);
  }
}

class Particle{
  constructor(x,y,s,col){
    this.pos = createVector(x,y);
    this.prev = this.pos.copy();
    this.vel = createVector(random(-0.6,0.6), random(-1.2,0));
    this.acc = createVector();
    this.size = s;
    this.col = col;
    this.life = 255;
    this.noiseSeed = random(10);
  }
  reset(x,y,s,col){
    this.pos.set(x,y);
    this.prev = this.pos.copy();
    this.vel.set(random(-0.6,0.6), random(-1.2,0));
    this.acc.set(0,0);
    this.size = s;
    this.col = col;
    this.life = 255;
    this.noiseSeed = random(10);
  }
  applyForce(f){ this.acc.add(f); }
  update(){
    // buoyancy: upward force stronger when particle is lower (y larger)
    let depthFactor = constrain(this.pos.y / height, 0, 1);
    let buoyancy = -0.09 * depthFactor; // negative = upward

    // fluid flow from Perlin noise
    let nx = noise(this.pos.x * 0.005, this.pos.y * 0.005, frameCount * 0.002 + this.noiseSeed) - 0.5;
    let flow = createVector(nx * 0.7, -abs(nx) * 0.05);

    this.applyForce(flow);
    // slight gravity to balance (small positive)
    this.applyForce(createVector(0, 0.006));
    // buoyant upwards
    this.applyForce(createVector(0, buoyancy));

    this.vel.add(this.acc);
    this.vel.mult(0.985);
    this.prev = this.pos.copy();
    this.pos.add(this.vel);
    this.acc.mult(0);

    // life fades slower when higher (gives lingering near top)
    this.life -= map(this.pos.y, 0, height, 0.4, 1.6);
  }
  draw(){
    push();
    // lighter-weight halo: use additive blending but avoid canvas shadowBlur
    let a = constrain(this.life, 0, 255);
    noStroke();
    blendMode(ADD);
    // draw a couple additive ellipses to simulate glow (cheaper than shadow blur)
    let halo1 = this.size * 1.6;
    let halo2 = this.size * 3.0;
    fill(red(this.col), green(this.col), blue(this.col), a * 0.28);
    ellipse(this.pos.x, this.pos.y, halo2);
    fill(red(this.col), green(this.col), blue(this.col), a * 0.44);
    ellipse(this.pos.x, this.pos.y, halo1);
    blendMode(BLEND);

    // core
    fill(red(this.col), green(this.col), blue(this.col), a);
    ellipse(this.pos.x, this.pos.y, this.size);

    // trailing stroke (keep modest weight)
    stroke(red(this.col), green(this.col), blue(this.col), a * 0.7);
    strokeWeight(map(this.size,8,26,0.9,4));
    line(this.pos.x, this.pos.y, this.prev.x, this.prev.y);
    pop();
  }
  isDead(){
    return (this.life <= 0) || (this.pos.y < -60) || (this.pos.x < -200) || (this.pos.x > width + 200);
  }
}

class Bubble{
  constructor(x,y){
    this.pos = createVector(x,y);
    this.vel = createVector(random(-0.2,0.2), random(-1.0, -0.3));
    this.size = random(4, 12);
    this.life = 200 + random(60);
  }
  update(){
    // bubbles have slight horizontal noise and upward lift
    let n = noise(this.pos.x*0.01, this.pos.y*0.01, frameCount*0.01) - 0.5;
    this.vel.x += n * 0.02;
    this.vel.mult(0.995);
    this.pos.add(this.vel);
    this.life -= 1.2;
  }
  draw(){
    push();
    noFill();
    stroke(255, 255, 255, map(this.life,0,260,0,120));
    strokeWeight(1.2);
    ellipse(this.pos.x, this.pos.y, this.size);
    pop();
  }
  isDead(){ return this.life <= 0 || this.pos.y < -40; }
}
