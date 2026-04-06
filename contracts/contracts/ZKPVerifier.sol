// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// REPLACE WITH snarkjs-generated verifier after running packages/circuits/scripts/build.sh
interface IAgeCheckVerifier {
    function verifyProof(
        uint[2] calldata a,
        uint[2][2] calldata b,
        uint[2] calldata c,
        uint[2] calldata input
    ) external view returns (bool);
}

// REPLACE WITH snarkjs-generated verifier after running packages/circuits/scripts/build.sh
interface IStateCheckVerifier {
    function verifyProof(
        uint[2] calldata a,
        uint[2][2] calldata b,
        uint[2] calldata c,
        uint[1] calldata input
    ) external view returns (bool);
}

// REPLACE WITH snarkjs-generated verifier after running packages/circuits/scripts/build.sh
interface IIncomeCheckVerifier {
    function verifyProof(
        uint[2] calldata a,
        uint[2][2] calldata b,
        uint[2] calldata c,
        uint[1] calldata input
    ) external view returns (bool);
}

contract ZKPVerifier {
    IAgeCheckVerifier public immutable ageVerifier;
    IStateCheckVerifier public immutable stateVerifier;
    IIncomeCheckVerifier public immutable incomeVerifier;

    constructor(address ageVerifierAddress, address stateVerifierAddress, address incomeVerifierAddress) {
        ageVerifier = IAgeCheckVerifier(ageVerifierAddress);
        stateVerifier = IStateCheckVerifier(stateVerifierAddress);
        incomeVerifier = IIncomeCheckVerifier(incomeVerifierAddress);
    }

    function verifyAgeProof(
        uint[2] calldata a,
        uint[2][2] calldata b,
        uint[2] calldata c,
        uint[2] calldata input
    ) external view returns (bool) {
        if (address(ageVerifier) == address(0)) {
            return false;
        }

        return ageVerifier.verifyProof(a, b, c, input);
    }

    function verifyStateProof(
        uint[2] calldata a,
        uint[2][2] calldata b,
        uint[2] calldata c,
        uint[1] calldata input
    ) external view returns (bool) {
        if (address(stateVerifier) == address(0)) {
            return false;
        }

        return stateVerifier.verifyProof(a, b, c, input);
    }

    function verifyIncomeProof(
        uint[2] calldata a,
        uint[2][2] calldata b,
        uint[2] calldata c,
        uint[1] calldata input
    ) external view returns (bool) {
        if (address(incomeVerifier) == address(0)) {
            return false;
        }

        return incomeVerifier.verifyProof(a, b, c, input);
    }
}
