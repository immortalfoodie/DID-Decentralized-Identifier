declare module 'snarkjs' {
  export interface Groth16Proof {
    pi_a: string[];
    pi_b: string[][];
    pi_c: string[];
    protocol: string;
    curve: string;
  }

  export namespace groth16 {
    function verify(
      verificationKey: unknown,
      publicSignals: string[],
      proof: Groth16Proof
    ): Promise<boolean>;
  }
}
