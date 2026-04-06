pragma circom 2.0.0;
include "circomlib/circuits/comparators.circom";

template StateCheck() {
    signal input stateCode;
    signal input allowedStateCode;

    component eq = IsEqual();
    eq.in[0] <== stateCode;
    eq.in[1] <== allowedStateCode;
    eq.out === 1;
}

component main {public [allowedStateCode]} = StateCheck();
