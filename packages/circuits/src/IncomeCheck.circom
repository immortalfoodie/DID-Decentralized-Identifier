pragma circom 2.0.0;
include "circomlib/circuits/comparators.circom";

template IncomeCheck() {
    signal input annualIncome;
    signal input maxBracket;

    component lte = LessEqThan(64);
    lte.in[0] <== annualIncome;
    lte.in[1] <== maxBracket;
    lte.out === 1;
}

component main {public [maxBracket]} = IncomeCheck();
