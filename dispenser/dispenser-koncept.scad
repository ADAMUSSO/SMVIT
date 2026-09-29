// SMVIT: priestorovy KONCEPT, nie overeny vyrobny model. Jednotky: mm.
// Rozmery zuvacky su ilustracne. Pred tlacou precitaj NAVRH.md.
// Prepinace: mount = "stand" / "clamp"; section = true / false.
mount = "stand";
section = true;
show_sensor_zone = true; // modry kuzel je iba pomocka v nahlade
rotor_angle = 0; // 0: naplnenie, 180: vydanie, potom navrat na 0
gum_l = 20;
gum_w = 11;
gum_h = 6;
clearance_xy = 1; // celkove zvacsenie otvoru, nie na kazdej strane
rotor_h = 7;
$fn = 72;

module box(pos, size) { translate(pos) cube(size); }
module pocket(x, z, height) {
    translate([x-(gum_l+clearance_xy)/2,-(gum_w+clearance_xy)/2,z])
        cube([gum_l+clearance_xy,gum_w+clearance_xy,height]);
}
module plate(z, inlet) {
    difference() {
        translate([0,0,z]) cylinder(h=3,r=33);
        pocket(inlet,z-1,5);
        if (z<116) translate([0,0,z-1]) cylinder(h=5,d=5);
    }
}
module rotor() {
    rotate([0,0,rotor_angle]) difference() {
        translate([0,0,116]) cylinder(h=rotor_h,r=32);
        pocket(18,115,rotor_h+2);
        translate([0,0,115]) cylinder(h=rotor_h+2,d=4);
    }
}
module magazine() {
    difference() {
        box([5,-9,126.4],[26,18,87]);
        pocket(18,125,91);
        if(section) box([3,-11,125],[30,10,91]);
    }
}
module shell() {
    difference() {
        box([-40,-35,85],[80,70,136]);
        box([-37.5,-32.5,87.5],[75,65,135]);
        box([-30,-37,91],[24,7,20]);
        box([17,-24,84],[12,12,7]); // volny vyhlad optiky cez dno
        if(section) box([-41,-36,87.5],[82,36,135]);
    }
}
module back_interface() {
    difference() {
        box([-31,35,130],[62,5,36]);
        for(x=[-24,24]) for(z=[137,159])
            translate([x,41,z]) rotate([90,0,0]) cylinder(h=8,d=3.4);
    }
}
module upright() {
    difference() {
        box([-32,40,6],[64,8,160]);
        for(x=[-24,24]) for(z=[137,159])
            translate([x,49,z]) rotate([90,0,0]) cylinder(h=10,d=3.4);
    }
}
module stand() {
    box([-60,-70,0],[120,125,7]);
    upright();
    // Vystuhy stojana; rozmery a stabilitu este treba overit.
    for(x=[-31,27]) hull() {
        box([x,-25,7],[4,70,3]);
        box([x,40,90],[4,5,3]);
    }
}
module clamp() {
    difference() {
        union() {
            box([-32,40,78],[64,8,88]);
            box([-32,40,78],[64,68,8]);
            box([-32,100,30],[64,8,56]);
            box([-32,48,30],[64,60,8]);
        }
        for(x=[-24,24]) for(z=[137,159])
            translate([x,49,z]) rotate([90,0,0]) cylinder(h=10,d=3.4);
        translate([0,78,29]) cylinder(h=10,d=6.5);
    }
}
module chute() {
    // Sklz: zadna cast pod vydajnym otvorom, predna pri vyusteni.
    hull() {
        box([-31,6,109],[26,2,2]);
        box([-31,-43,91],[26,2,2]);
    }
    for(x=[-33,-5]) hull() {
        box([x,6,109],[2,2,10]);
        box([x,-43,91],[2,2,10]);
    }
}

color([0.72,0.76,0.79]) shell();
color([0.40,0.46,0.50]) back_interface();
color([0.22,0.50,0.52]) if(mount=="stand") stand(); else clamp();
color([0.80,0.83,0.84]) {
    plate(112.6,-18);
    plate(123.4,18);
    magazine();
    chute();
    if(!section) box([-41,-36,221],[82,72,4]);
}
color([0.94,0.59,0.23]) rotor();
// Elektronika predstavuje iba priestorove obalky, nie presne kupene diely.
color([0.25,0.45,0.72]) box([-6,-6,90],[12,23,22]); // servo
color([0.22,0.52,0.32]) box([7,-29,91],[30,22,2]); // snimac smerom dole
color("Black") box([20.5,-20.5,89],[5,5,2]); // optika pod doskou
if(show_sensor_zone) %color([0,0.8,1,0.2])
    translate([23,-18,88.5]) rotate([180,0,0]) cylinder(h=55,r1=0.5,r2=12.5);
color([0.22,0.52,0.32]) box([-34,23,91],[45,3,18]); // riadiaca doska
if(section) color([0.96,0.90,0.75])
    for(i=[0:12]) box([18-gum_l/2,-gum_w/2,127+i*6.5],[gum_l,gum_w,gum_h]);
if(mount=="clamp") {
    color([0.5,0.5,0.5]) translate([0,78,22]) cylinder(h=31,d=6);
    color([0.4,0.4,0.4]) translate([0,78,50]) cylinder(h=3,d=20);
    color([0.22,0.50,0.52]) translate([0,78,20]) cylinder(h=5,d=26);
    %box([-70,49,53],[140,50,25]); // iba referencia dosky stola
}
