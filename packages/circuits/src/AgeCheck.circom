pragma circom 2.0.0;
include "circomlib/circuits/comparators.circom";

template AgeCheck() {
    signal input dateOfBirth;
    signal input currentDate;
    signal input minAgeSeconds;

    signal diff <== currentDate - dateOfBirth;

    component gte = GreaterEqThan(64);
    gte.in[0] <== diff;
    gte.in[1] <== minAgeSeconds;
    gte.out === 1;
}

component main {public [currentDate, minAgeSeconds]} = AgeCheck();
