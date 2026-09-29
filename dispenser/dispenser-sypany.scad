// SMVIT v0.2: SYPANY ZASOBNIK. Koncept na mechanicku skusku, nie hotovy vyrobok.
// Milimetre. Rozmery zuvaciek su zatial ILUSTRACNE. Pozri SYPANY-NAVRH.md.
// Moduly uchytenia zdielame s prvou verziou; oba subory ponechaj spolu.
use <dispenser-koncept.scad>

/* [Zobrazenie] */
mount = "stand"; // [stand:Stojan,clamp:Svorka]
section = true;
show_lid = false;
show_gums = true;
show_sensor_zone = true;
// 0 = kapsa pod zasobnikom, 180 = kapsa nad sklzom
rotor_angle = 0; // [0:5:180]
// Pre kontrolu samotneho mechanizmu alebo jednotliveho dielu.
part = "assembly"; // [assembly,mechanism,rotor,hopper,gate,bottom]

/* [Skusobne rozmery] */
gum_l = 20;
gum_w = 11;
gum_h = 6;
pocket_d = 24;
pocket_h = 6.6;
running_gap = 0.35;

/* [Hidden] */
$fn = 64;
R = 42;
track_r = 27;
rz = 143;
gate_z = rz + pocket_h + running_gap;
bottom_z = rz - running_gap - 3;
sensor_z = 110;
// Kamera: po otvoreni je viditelny zasobnik, vyustenie aj podveseny snimac.
$vpr = [66,0,24];
$vpt = [0,0,126];
$vpd = 710;
assert(pocket_d/2+track_r < R, "Kapsa musi ostat v obvode kotuca.");
assert(pocket_h < 2*gum_h, "Kapsa je prilis hlboka pre skusobnu zuvacku.");

module block(p,s) { translate(p) cube(s); }
module front_cut() { if(section) block([-70,-75,93],[140,75,165]); }
module rear_sector(r,z,h,ymin) {
    intersection() {
        translate([0,0,z]) cylinder(r=r,h=h);
        block([-r,ymin,z-0.1],[2*r,r-ymin+1,h+0.2]);
    }
}
module hopper() {
    difference() {
        union() {
            hull() {
                rear_sector(46,gate_z+3,1,7);
                translate([0,0,189]) cylinder(r=48,h=1);
            }
            translate([0,0,189]) cylinder(r=48,h=49);
        }
        hull() {
            rear_sector(41,gate_z-0.5,1,10);
            translate([0,0,189]) cylinder(r=45,h=1);
        }
        translate([0,0,188.9]) cylinder(r=45,h=52);
        front_cut();
    }
}
module rotor() {
    rotate([0,0,rotor_angle]) difference() {
        translate([0,0,rz]) cylinder(r=R,h=pocket_h);
        translate([0,track_r,rz-1]) cylinder(d=pocket_d,h=pocket_h+2);
        translate([0,0,rz-1]) cylinder(d=4.4,h=pocket_h+2);
        // Plytke zapustene ryhy pomahaju pri skusobnom rozkyvani davky.
        for(a=[30,70,110,150]) rotate([0,0,a])
            block([10,-0.6,rz+pocket_h-0.35],[25,1.2,0.6]);
    }
}
module bottom_plate() {
    difference() {
        translate([0,0,bottom_z]) cylinder(r=45,h=3);
        translate([0,-track_r,bottom_z-1]) cylinder(d=pocket_d+2,h=5);
        translate([0,0,bottom_z-1]) cylinder(d=5,h=5);
    }
}
module gate() {
    // Pevny predny kryt oddeluje oblast plnenia od oblasti vydaja.
    intersection() {
        translate([0,0,gate_z]) cylinder(r=45,h=3);
        block([-46,-46,gate_z-1],[92,53,5]);
    }
}
module wiper() {
    // Drziak a pruzne jazicky su navrh na skusku, nie zaruka oddelenia kusu.
    color("DarkSlateGray") block([-43,4,gate_z+11],[86,5,4]);
    color("MediumPurple") for(x=[-39:3:39])
        block([x,5.5,rz+pocket_h-0.15],[1.7,1,15]);
}
module casing() {
    difference() {
        translate([0,0,94]) cylinder(r=49,h=gate_z+3-94);
        translate([0,0,97]) cylinder(r=46,h=gate_z+5-97);
        block([-16,-51,102],[32,24,29]);
        // Vyvod kablov do predneho senzora.
        block([33,-51,111],[10,24,5]);
        front_cut();
    }
}
module chute() {
    hull() {
        block([-14,-13,133],[28,2,2]);
        block([-14,-58,102],[28,2,2]);
    }
    for(x=[-16,14]) hull() {
        block([x,-13,133],[2,2,12]);
        block([x,-58,102],[2,2,12]);
    }
}
module sensor() {
    // Posun celeho modulu o 14 mm: sklz konci na x=16, drziak zacina na x=21.
    translate([14,0,0]) {
    // Board under its mounting roof: no opaque plastic below the optics.
    color("SlateGray") {
        block([7,-67,113],[38,29,3]);
        block([8,-41,113],[36,6,14]);
    }
    color("ForestGreen") block([11,-64,sensor_z],[30,22,1.6]);
    color("Black") block([23.5,-55.5,sensor_z-1.5],[5,5,1.5]);
    color("Cyan") for(x=[24.8,27.2])
        translate([x,-53,sensor_z-1.8]) cylinder(d=1.1,h=0.4);
    color("White") translate([26,-67.15,114]) rotate([90,0,0])
        linear_extrude(height=0.35) text("SENZOR",size=4,halign="center");
    if(show_sensor_zone) {
        // Len vizualna pomocka: IR nie je viditelny modry luc.
        // Priblizne 25-stupnove zorne pole; skutocny dosah nastavi program.
        %color([0,0.8,1,0.22]) translate([26,-53,sensor_z-2]) rotate([180,0,0])
            cylinder(h=65,r1=0.6,r2=15);
        %color([0,0.8,1,0.22]) translate([10,-53,46]) scale([39,20,1]) cylinder(r=1,h=1);
    }
    }
}
module mount_interface() {
    difference() {
        block([-31,45,130],[62,10,36]);
        for(x=[-24,24]) for(z=[137,159])
            translate([x,56,z]) rotate([90,0,0]) cylinder(h=12,d=3.4);
    }
}
module drive() {
    // SG90 obalka + priestor pre paku, hriadel a samostatne ulozenie kotuca.
    color("RoyalBlue") block([-6,-6,113],[12,23,22]);
    color("Silver") translate([0,0,135]) cylinder(d=4,h=8);
    color("White") block([-11,-2,136],[22,4,2]);
    color("SlateGray") for(x=[-10,6]) block([x,-7,108],[4,26,5]);
    color("ForestGreen") block([-24,32,104],[45,3,18]);
}
module sample_gum(p,angle=0) {
    translate(p) rotate([0,0,angle]) hull()
        for(x=[-(gum_l-gum_w)/2,(gum_l-gum_w)/2])
            translate([x,0,0]) scale([1,1,gum_h/gum_w]) sphere(d=gum_w,$fn=20);
}
module sample_load() {
    // Ukazkove rozlozenie, nejde o simulaciu sypania ani deklarovanu kapacitu.
    color("Wheat") {
        for(k=[0:2]) for(i=[0:3])
            sample_gum([-24+16*i,8+(i%2)*12,194+k*12],17+37*i+21*k);
        sample_gum([0,27,169],35);
        rotate([0,0,rotor_angle]) sample_gum([0,track_r,rz+gum_h/2+0.1],20);
    }
}
module mechanism() {
    color("LightGray") bottom_plate();
    color("DarkOrange") rotor();
    // Priesvitny kryt v reze ukazuje kapsu, ale zostava pritomny v modeli.
    color([0.70,0.76,0.82,section?0.3:1]) gate();
    wiper();
}

if(part=="rotor") translate([0,0,-rz]) rotor();
else if(part=="hopper") hopper();
else if(part=="gate") translate([0,0,-gate_z]) gate();
else if(part=="bottom") translate([0,0,-bottom_z]) bottom_plate();
else if(part=="mechanism") { mechanism(); color("LightGray") hopper(); }
else {
    color("Teal") translate([0,15,0]) if(mount=="stand") stand(); else clamp();
    color("SlateGray") mount_interface();
    color("LightGray") { casing(); hopper(); chute(); }
    mechanism(); drive(); sensor();
    if(show_gums) sample_load();
    if(show_lid) color("Teal") difference() {
        translate([0,0,239]) cylinder(r=50,h=5);
        translate([0,0,238.5]) cylinder(r=48.4,h=3);
    }
    if(mount=="clamp") {
        color("Silver") translate([0,93,22]) cylinder(h=31,d=6);
        color("DimGray") translate([0,93,50]) cylinder(h=3,d=20);
        color("Teal") translate([0,93,20]) cylinder(h=5,d=26);
        %block([-70,64,53],[140,50,25]);
    }
}
