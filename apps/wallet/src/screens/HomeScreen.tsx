import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { issueCredential } from '../api/issuerClient';
import { ScreenShell } from '../components/layout/ScreenShell';
import { CredentialCard } from '../components/ui/CredentialCard';
import { DIDDisplay } from '../components/ui/DIDDisplay';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { Toast } from '../components/ui/Toast';
import { useToast } from '../components/ui/useToast';
import { useCredentialStore } from '../stores/credentialStore';
import { useIdentityStore } from '../stores/identityStore';
import { useTheme } from '../theme/useTheme';
import { decodeCredentialJwt } from '../utils/jwt';
import { sha256Hex } from '../utils/hash';
import { parseDateToUnixSeconds } from '../utils/time';

type CredentialType = 'AadhaarVC' | 'PANVC';

export function HomeScreen(): JSX.Element {
  const { colors, styles: themeStyles } = useTheme();
  const toast = useToast();

  const did = useIdentityStore((state) => state.did);
  const initIdentity = useIdentityStore((state) => state.initIdentity);
  const isCreatingIdentity = useIdentityStore((state) => state.isCreatingIdentity);

  const credentials = useCredentialStore((state) => state.credentials);
  const isLoading = useCredentialStore((state) => state.isLoading);
  const error = useCredentialStore((state) => state.error);
  const loadCredentials = useCredentialStore((state) => state.loadCredentials);
  const addCredential = useCredentialStore((state) => state.addCredential);

  const [issuing, setIssuing] = useState(false);
  const [credentialType, setCredentialType] = useState<CredentialType>('AadhaarVC');

  const [aadhaarName, setAadhaarName] = useState('Asha Verma');
  const [aadhaarDob, setAadhaarDob] = useState('1990-02-10');
  const [aadhaarGender, setAadhaarGender] = useState<'M' | 'F' | 'T'>('F');
  const [aadhaarStateName, setAadhaarStateName] = useState('Maharashtra');
  const [aadhaarStateCode, setAadhaarStateCode] = useState('27');
  const [aadhaarPincode, setAadhaarPincode] = useState('400001');

  const [panNumber, setPanNumber] = useState('AAAAA1234A');
  const [panFullName, setPanFullName] = useState('Asha Verma');
  const [panDob, setPanDob] = useState('1990-02-10');
  const [aadhaarLinked, setAadhaarLinked] = useState(true);

  useEffect(() => {
    if (!did) {
      void initIdentity();
    }

    void loadCredentials();
  }, [did, initIdentity, loadCredentials]);

  const didStatus = useMemo(() => {
    if (isCreatingIdentity) {
      return 'Creating identity...';
    }

    if (!did) {
      return 'No DID found yet.';
    }

    return 'Identity ready.';
  }, [did, isCreatingIdentity]);

  const onIssueCredential = async (): Promise<void> => {
    if (!did) {
      toast.show('Initialize identity before issuing credentials.', 'warning');
      return;
    }

    setIssuing(true);

    try {
      const requestPayload =
        credentialType === 'AadhaarVC'
          ? {
              credentialType,
              subjectDid: did,
              nameHash: sha256Hex(aadhaarName.trim().toLowerCase()),
              dateOfBirth: parseDateToUnixSeconds(aadhaarDob),
              gender: aadhaarGender,
              stateName: aadhaarStateName.trim(),
              stateCode: Number(aadhaarStateCode),
              pincode: aadhaarPincode
            }
          : {
              credentialType,
              subjectDid: did,
              panHash: sha256Hex(panNumber.trim().toUpperCase()),
              fullName: panFullName.trim(),
              dob: parseDateToUnixSeconds(panDob),
              aadhaarLinked
            };

      const response = await issueCredential(requestPayload);
      const decoded = decodeCredentialJwt(response.vcJwt);
      const issuerRaw = decoded.vc?.issuer;
      const issuerDid =
        typeof issuerRaw === 'string'
          ? issuerRaw
          : issuerRaw && typeof issuerRaw.id === 'string'
            ? issuerRaw.id
            : 'did:ethr:sepolia:0x0000000000000000000000000000000000000000';

      await addCredential({
        id: response.credentialId,
        vcJwt: response.vcJwt,
        encryptedCid: response.encryptedCid,
        statusListIndex: response.statusListIndex,
        credentialType: response.credentialType,
        issuerDid,
        issuedAt: response.issuedAt,
        revoked: false,
        createdAt: Date.now(),
        meta:
          credentialType === 'AadhaarVC'
            ? {
                name: aadhaarName,
                dateOfBirth: parseDateToUnixSeconds(aadhaarDob),
                gender: aadhaarGender,
                stateName: aadhaarStateName,
                stateCode: Number(aadhaarStateCode),
                pincode: aadhaarPincode
              }
            : {
                panNumber,
                fullName: panFullName,
                dob: parseDateToUnixSeconds(panDob),
                aadhaarLinked
              }
      });

      toast.show('Credential issued and stored locally.', 'success');
    } catch (issueError) {
      const message = issueError instanceof Error ? issueError.message : 'Credential issuance failed.';
      toast.show(message, 'error');
    } finally {
      setIssuing(false);
    }
  };

  return (
    <ScreenShell>
      <Toast visible={toast.visible} message={toast.message} variant={toast.variant} offset={toast.offset} />

      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>WALLET HOME</Text>
          <Text style={{ color: colors.textSecondary }}>{didStatus}</Text>
        </View>
        <ThemeToggle />
      </View>

      <Card>
        <Text style={[styles.label, { color: colors.textMuted }]}>DID</Text>
        {did ? <DIDDisplay did={did} size="lg" /> : <Text style={{ color: colors.textSecondary }}>Generating identity...</Text>}
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>ISSUE NEW CREDENTIAL</Text>

        <View style={styles.segmentRow}>
          <Button
            variant={credentialType === 'AadhaarVC' ? 'purple' : 'ghost'}
            size="sm"
            label="Aadhaar"
            onPress={() => setCredentialType('AadhaarVC')}
          />
          <Button
            variant={credentialType === 'PANVC' ? 'purple' : 'ghost'}
            size="sm"
            label="PAN"
            onPress={() => setCredentialType('PANVC')}
          />
        </View>

        {credentialType === 'AadhaarVC' ? (
          <View style={styles.form}>
            <TextInput value={aadhaarName} onChangeText={setAadhaarName} placeholder="Full name" style={[themeStyles.input, styles.input]} />
            <TextInput value={aadhaarDob} onChangeText={setAadhaarDob} placeholder="DOB (YYYY-MM-DD)" style={[themeStyles.input, styles.input]} />
            <View style={styles.segmentRow}>
              {(['M', 'F', 'T'] as const).map((option) => (
                <Button
                  key={option}
                  variant={aadhaarGender === option ? 'primary' : 'ghost'}
                  size="sm"
                  label={option}
                  onPress={() => setAadhaarGender(option)}
                />
              ))}
            </View>
            <TextInput value={aadhaarStateName} onChangeText={setAadhaarStateName} placeholder="State name" style={[themeStyles.input, styles.input]} />
            <TextInput value={aadhaarStateCode} onChangeText={setAadhaarStateCode} keyboardType="number-pad" placeholder="State code" style={[themeStyles.input, styles.input]} />
            <TextInput value={aadhaarPincode} onChangeText={setAadhaarPincode} keyboardType="number-pad" placeholder="Pincode" style={[themeStyles.input, styles.input]} />
          </View>
        ) : (
          <View style={styles.form}>
            <TextInput value={panNumber} onChangeText={setPanNumber} placeholder="PAN number" autoCapitalize="characters" style={[themeStyles.input, styles.input]} />
            <TextInput value={panFullName} onChangeText={setPanFullName} placeholder="Full name" style={[themeStyles.input, styles.input]} />
            <TextInput value={panDob} onChangeText={setPanDob} placeholder="DOB (YYYY-MM-DD)" style={[themeStyles.input, styles.input]} />
            <View style={styles.switchRow}>
              <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>Aadhaar linked</Text>
              <Switch value={aadhaarLinked} onValueChange={setAadhaarLinked} trackColor={{ false: '#A9A9A9', true: colors.accentGreen }} />
            </View>
          </View>
        )}

        <Button variant="primary" label="Issue Credential" loading={issuing} onPress={() => void onIssueCredential()} />
      </Card>

      <Card>
        <View style={styles.credentialsHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>MY CREDENTIALS</Text>
          <Button variant="ghost" size="sm" label="Refresh" loading={isLoading} onPress={() => void loadCredentials()} />
        </View>

        {error ? <Text style={[styles.errorText, { color: colors.accentCoral }]}>{error}</Text> : null}

        <View style={{ gap: 10 }}>
          {credentials.length === 0 ? (
            <Text style={{ color: colors.textMuted }}>No credentials issued yet.</Text>
          ) : (
            credentials.map((credential, index) => (
              <CredentialCard
                key={credential.id}
                credential={credential}
                index={index}
                onPress={() => {
                  router.push(`/credential/${encodeURIComponent(credential.id)}`);
                }}
              />
            ))
          )}
        </View>
      </Card>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  title: {
    fontSize: 30,
    fontWeight: '900'
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '900'
  },
  label: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 6
  },
  form: {
    gap: 8,
    marginTop: 10,
    marginBottom: 12
  },
  input: {
    minHeight: 48
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  credentialsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  errorText: {
    marginBottom: 8,
    fontWeight: '700'
  }
});
