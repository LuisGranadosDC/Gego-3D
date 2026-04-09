// Moving Gego vertices in 3D  As of 260320 1420
// Add sketch container to help put Return button below main window on website.
// Synced with tablet? Now 0409 1757
let vert = {};
let nextID; // used to create key for vert pseudo-dictionary
let neighbors = new Set();  // not sure it should be here ... 
let startVertDist;
let threshold;
let cellsPerSide;
let zstart;
let perlSpeed;
let yrot;
let nudgeFactor;
let myFont;
let centerVec;
let midZ;

function preload() {
  myFont = loadFont('arialbd.ttf');
}

function setup() {
  pixelDensity(1); // Forces both laptop and tablet to use the same coordinate logic
  createCanvas(windowWidth, windowHeight, WEBGL);

  // USE NEXT LINE WHEN LOADING TO DREAMHOST
  //createCanvas(windowWidth, windowHeight, WEBGL).parent('sketch-container');
  frameRate(60);
  textFont(myFont);
  // sketch-container is to help put Return button below the sketch on website
  //print("Width is", width);
  nextID = 0;
  yrot = 0.01;
  centerVec = createVector(0, 0, 0);
  nudgeFactor = 0.99992; // 0.99995 seems an ok rate at 260320 1400
  startVertDist = 100; // started at 80
  cellsPerSide = 4; // how many squares of size startVertDist per side. Started at 6. 8 looks good.
  midZ = zstart * (1 - cellsPerSide * startVertDist / 2); // should me middle of depth
  zstart = -800; // z value of front face vertices. Was -600 260331
  // Back face vertices are at zstart + cellsPerSide * startVertDist
  threshold = startVertDist + 10; // add a little to make sure we get all the neighbors. 
  perlSpeed = 8.0; // Control strength of all Perlin offsets, which still vary individually
  makeGrid();
  textSize(30);
  findNeighbors(threshold); // threshold distance to find neighbors
  fill(0);
  //print("Ending setup, Length of array: ", vert.length);
  //ortho(); // Makes lines skinnier. May have other bad effects?
}

function draw() {
  background("wheat"); // 
  //background("yellow");
  push();
  // Move to the top-left relative to the center origin
  // For a 400x400 canvas, this would be (-190, -180)
  translate(-width / 2 + 10, -height / 2 + 30, 0);
  fill(55, 55, 55);
  //text("260320 1400", 0, 0);
  //text("Width: " + width, 0, 0);
  pop();

  // rotate the object aroud 3 axes, slightly varying rates for variety
  //rotateX(PI/12 + frameCount * 0.005);   
  //rotateY(frameCount * yrot); // had been PI/12 ... dk why RESTORE WHEN DOEN WITH TEXT
  //yrot += .0001;
  //rotateZ(PI/12 + frameCount * 0.012);
  rotateY(PI / 18); // 260401 was /24 

  // show the grid before moving verts, so we can see the original positions and connections.
  showGrid();
  // move verts randomly
  for (let i in vert) {
    vert[i].moveVertPerlin();
    //vert[i].moveVertRandom();
    //vert[i].moveVertGaussian();
    //vert[i].nudgeToCenter();
    vert[i].pushToRight(); // Added 260401. Push left side to right

    vert[i].bisectIfApart(i); // Check if any neighbors have drifted apart -- if so, add a vert
    vert[i].combineIfClose(i); // If neighbors close, combine them
  } // end for i 

  // kill hangers -- if no neighbors. 
  // Must be a separate loop because combineIfClose() kills some i's
  for (let j in vert) {
    if (vert[j].neighbors.size == 0) {
      delete vert[j];
    }
  } // end second for j - kill hangers

} // end draw()

function makeGrid() {
  // First do front face -- z = 100
  let zoff = random(.08, .1) * perlSpeed;
  for (let x = -cellsPerSide * startVertDist / 2;
    x <= cellsPerSide * startVertDist / 2; x += startVertDist) {
    let xoff = random(.1, .3) * perlSpeed;
    for (let y = -cellsPerSide * startVertDist / 2;
      y <= cellsPerSide * startVertDist / 2; y += startVertDist) {
      let yoff = random(.1, .3) * perlSpeed;
      let z = zstart; // was 100 -- move back a little to make sure we see the front face vertices.
      //vert.push(new Vert(createVector(x, y, z), 1, color(0, 0, 250), xoff, yoff, zoff));
      vert[nextID] = new Vertex(createVector(x, y, z), 2, color(0, 0, 250), xoff, yoff, zoff);
      nextID++;
      zoff += 0.0123 * perlSpeed;
    } // end for y
    xoff += 0.108 * perlSpeed;
  } // end for x

  // Now do back face -- z = 100 + cellsPerSide * startVertDist
  zoff = random(.008, .01) * perlSpeed;
  for (let x = -cellsPerSide * startVertDist / 2; x <= cellsPerSide * startVertDist / 2; x += startVertDist) {
    let xoff = random(.01, .03) * perlSpeed;
    for (let y = -cellsPerSide * startVertDist / 2; y <= cellsPerSide * startVertDist / 2; y += startVertDist) {
      let yoff = random(.01, .03) * perlSpeed;
      let z = zstart + cellsPerSide * startVertDist;
      vert[nextID] = new Vertex(createVector(x, y, z), 2, color(0, 0, 250), xoff, yoff, zoff);
      nextID++;
      zoff += 0.0123 * perlSpeed;
    } // end for y
    xoff += 0.108 * perlSpeed;
  } // end for x

  // Now do interior squares -- z = zstart + n*startVertDist, n = 1 to cellsPerSide-1
  for (let n = 1; n < cellsPerSide; n++) {
    let zoff = random(.008, .01) * perlSpeed;
    let z = zstart + n * startVertDist;
    // top edge
    let y = -cellsPerSide * startVertDist / 2;
    for (let x = -cellsPerSide * startVertDist / 2;
      x <= cellsPerSide * startVertDist / 2;
      x += startVertDist) {
      let xoff = random(.01, .03) * perlSpeed;
      let yoff = random(.01, .03) * perlSpeed;
      vert[nextID] = new Vertex(createVector(x, y, z), 2, color(0, 0, 250), xoff, yoff, zoff);
      nextID++;
      zoff += 0.0123 * perlSpeed;
    }
    // bottom edge
    y = cellsPerSide * startVertDist / 2;
    for (let x = -cellsPerSide * startVertDist / 2; x <= cellsPerSide * startVertDist / 2; x += startVertDist) {
      let xoff = random(.01, .03) * perlSpeed;
      let yoff = random(.01, .03) * perlSpeed;
      vert[nextID] = new Vertex(createVector(x, y, z), 2, color(0, 0, 250), xoff, yoff, zoff);
      nextID++;
      zoff += 0.0123 * perlSpeed;
    }
    // left edge
    let x = -cellsPerSide * startVertDist / 2;
    for (let y = -cellsPerSide * startVertDist / 2 + startVertDist;
      y <= cellsPerSide * startVertDist / 2 - startVertDist;
      y += startVertDist) {
      let xoff = random(.01, .03) * perlSpeed;
      let yoff = random(.01, .03) * perlSpeed;
      // 260401 changed color to highlight changes to left side, which should push in from center
      vert[nextID] = new Vertex(createVector(x, y, z), 2, color(0, 100, 250), xoff, yoff, zoff);
      // Assign a destination vector for them to head toward
      vert[nextID].destination = createVector(3 * width / 4, 0, midZ);
      nextID++;
      //zoff += 0.0123 * perlSpeed;
    }
    // right edge
    x = cellsPerSide * startVertDist / 2;
    for (let y = -cellsPerSide * startVertDist / 2 + startVertDist; y <= cellsPerSide * startVertDist / 2 - startVertDist; y += startVertDist) {
      let xoff = random(.01, .03) * perlSpeed;
      let yoff = random(.01, .03) * perlSpeed;
      vert[nextID] = new Vertex(createVector(x, y, z), 2, color(0, 0, 250), xoff, yoff, zoff);
      nextID++;
      zoff += 0.0123 * perlSpeed;
    }
  } // end for n
  // print("End of makeGrid() Length of array: ", vert.length);
} // end makeGrid()

function findNeighbors(threshold) { // finds neighbors for every vert
  // Compare each vertex to every other vertex in the array. SLOW
  for (let i in vert) {
    for (let j in vert) {
      // use dist vector method to compare positions
      if (i != j && vert[i].pos.dist(vert[j].pos) < threshold) {
        vert[i].neighbors.add(j); // Change to sets 260310
      } // end if
    } // end for j
  } // end for i

} // end findNeighbors()

function showGrid() {
  for (let i in vert) {
    // draw the vertex point
    stroke(vert[i].shade);
    strokeWeight(9); // points uniform size, greater than thickest line
    point(vert[i].pos);
    strokeWeight(vert[i].thickness);
    // iterate over neighbors set and draw lines to each
    for (let neighborIndex of vert[i].neighbors) {
      if (neighborIndex in vert) {
        drawLine(vert[i].pos, vert[neighborIndex].pos);
      }
      else {
        vert[i].neighbors.delete(neighborIndex);
      }
    } // end for neighborIndex

  } // end for i iteration over all vertices
} // end showGrid()

// replace stupid line function that won't take vectors
function drawLine(v1, v2) {
  line(v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
}

function delay(m) {
  let stime = millis();
  while (millis() < stime + m) {
  } // end while 
} // end delay() Not really used here, slow enough as is

function mousePressed() {
  let fs = fullscreen();
  fullscreen(!fs);
} // end mousePressed 

function windowResized() {
  resizeCanvas(windowWidth, windowHeight)
}

function keyPressed() {
  // Check if the spacebar was pressed
  if (key === ' ') {
    noLoop();
    console.log("Sketch stopped. You can now examine the console.");
  }
} // end keyPressed()


class Vertex {
  constructor(temppos, tempthickness, tempshade, tempxoff, tempyoff, tempzoff) {
    this.pos = temppos;
    this.thickness = tempthickness; //  
    this.shade = tempshade;
    this.neighbors = new Set();
    this.xoff = tempxoff;
    this.yoff = tempyoff;
    this.zoff = tempzoff;
    this.destination = null;
  } // end properties

  moveVertRandom() {
    let change = createVector(random(-1, 1), random(-1, 1), random(-1, 1));
    this.pos.add(change);
  } // end moveVertRandom()

  moveVertGaussian() {
    let change = createVector(randomGaussian(0, 2), randomGaussian(0, 2), randomGaussian(0, 2));
    this.pos.add(change);
  } // end moveVertGaussian()

  moveVertPerlin() {
    let change = createVector(noise(this.xoff) * random(-2, 2), noise(this.yoff) * random(-2, 2), noise(this.zoff) * random(-2, 2));
    this.pos.add(change);
  } // end moveVertPerlin 

  // Added 260401. Supposed to push left side points to imaginary spot on far right
  pushToRight() {
    this.pos.lerp(this.destination, random(0.001));
  } // end pushToRight()

  nudgeToCenter() { // use discontinued 260401
    let decayPower = deltaTime / 16.66;
    // do something to make nudgeFactor different on left vs right of scree
    let nudgeAdjustmentX = map(this.pos.x, width * -.3, width * .3, -.0001, +0.00001);
    let nudgeAdjustmentY = map(this.pos.y, height * .3, height * -.3, -.0001, +0.00001);

    this.pos.mult(Math.pow(nudgeFactor + nudgeAdjustmentX + nudgeAdjustmentY, decayPower));
    // Works at 260320 1400
  }

  //260220: This should create a new vert, splitting a line that is too long
  bisectIfApart(callerId) { // callerId should be the key of the vert triggered this
    //print("In bisectIfApart(), callerId is: ", callerId);
    // note that callerId is the integer index. The "this" is the whole object.  
    if (this.neighbors.size > 0) { // don't test if neighbors empty
      for (let neighborIndex of this.neighbors) {
        // if verts too far apart
        if (vert[callerId].pos.dist(vert[neighborIndex].pos) > threshold * 1.5) { // crash 0426 1630
          print("Verts too far apart at callerId:", callerId);

          let farNeighborIndex = neighborIndex; // index of the far neighbor
          // create midpoint pos
          let midpoint = p5.Vector.lerp(this.pos, vert[neighborIndex].pos, 0.5);
          vert[nextID] = new Vertex(midpoint.copy(), 2, color(250, 250, 250),
            vert[callerId].xoff, vert[callerId].yoff, vert[callerId].zoff);
          print("New vert data: ", nextID, vert[nextID].pos.x, vert[nextID].pos.y,
            vert[nextID].pos.z, vert[nextID].thickness,
            vert[nextID].shade.toString(), vert[nextID].xoff, vert[nextID].yoff, vert[nextID].zoff);

          nextID++;

          // Change the element in vert[callerId].neighbors[] -->
          // Add the new set member, remove the old set member
          vert[callerId].neighbors.add(nextID - 1);
          vert[callerId].neighbors.delete(neighborIndex);
          // Now change the element in the far point vert
          vert[farNeighborIndex].neighbors.add(nextID - 1);
          vert[farNeighborIndex].neighbors.delete(callerId);
          // Added 260403 -- looks like no neighbor set was created for new vertex
          vert[nextID - 1].neighbors = new Set([callerId, farNeighborIndex]);
        } // end if dist threshold * 1.5     
      } // end for n -- compare with neighbors  
    }

  } // end bisectIfApart()

  combineIfClose(callerId) { // callerId should be the number in the vert array that triggered this
    for (let neighborIndex of this.neighbors) {
      if (this.pos.dist(vert[neighborIndex].pos) < threshold * 0.4) { // VERTS TOO CLOSE
        // fade color of its too-close neighbor before killing off callerId
        vert[neighborIndex].shade = color(
          vert[neighborIndex].shade.levels[0] + 50,
          vert[neighborIndex].shade.levels[1] + 50,
          vert[neighborIndex].shade.levels[2] * 0.5,
          vert[neighborIndex].shade.levels[3] * 0.5
        );

        //vert[neighborIndex].shade = "red"; // TEMPORARY
        // loop through ALL verts.  
        for (let i in vert) { // iterate through all object literal verts
          // delete any neighbor reference to vert about to die
          vert[i].neighbors.delete(callerId);
        } // end for i loop through all verts
        // delete the too-close vert
        delete vert[callerId];
        //findNeighbors(threshold); // redoes whole neighbors array to reattach hangers
      } // end if dist threshold * 0.5     
    } // end compare with neighbors  
  } // end combineIfClose

} // end class vert


