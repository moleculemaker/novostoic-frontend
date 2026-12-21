import { ThermodynamicalFeasibilityRequest } from './dg-predictor';

describe('ThermodynamicalFeasibilityRequest', () => {
  it('coerces string pH and ionicStrength inputs to numbers in toRequestBody()', () => {
    const req = new ThermodynamicalFeasibilityRequest();
    req.form.controls['ph'].setValue('6' as any);
    req.form.controls['ionicStrength'].setValue('0.05' as any);
    req.form.controls['reactions'].at(0).controls['reactionKeggId']?.setValue('C00001 <=> C00002');

    const body = req.toRequestBody();
    const jobInfo = JSON.parse(body.job_info);

    expect(jobInfo.ph).toBe(6);
    expect(typeof jobInfo.ph).toBe('number');
    expect(jobInfo.ionic_strength).toBe(0.05);
    expect(typeof jobInfo.ionic_strength).toBe('number');
  });

  it('preserves 0 and falls back to 7 / 0.1 for blank ph / ionicStrength', () => {
    const req = new ThermodynamicalFeasibilityRequest();
    req.form.controls['ph'].setValue('0' as any);
    req.form.controls['ionicStrength'].setValue(0);

    let jobInfo = JSON.parse(req.toRequestBody().job_info);
    expect(jobInfo.ph).toBe(0);
    expect(jobInfo.ionic_strength).toBe(0);

    req.form.controls['ph'].setValue('   ' as any);
    req.form.controls['ionicStrength'].setValue('   ' as any);
    jobInfo = JSON.parse(req.toRequestBody().job_info);
    expect(jobInfo.ph).toBe(7);
    expect(jobInfo.ionic_strength).toBe(0.1);
  });

  it('clears reaction fields while preserving reaction types on clearAllReactions()', () => {
    const req = new ThermodynamicalFeasibilityRequest();
    const rxn = req.form.controls['reactions'].at(0);
    rxn.controls['reactionKeggId']?.setValue('C00001 <=> C00002');
    req.clearAllReactions();

    expect(rxn.controls['type'].value).toBe('keggId');
    expect(rxn.controls['reactionKeggId']?.value).toBeNull();
  });

  it('enforces pH [0, 14] and ionicStrength [0, 0.5] bounds', () => {
    const req = new ThermodynamicalFeasibilityRequest();
    req.form.controls['ph'].setValue(-1);
    expect(req.form.controls['ph'].invalid).toBeTrue();
    req.form.controls['ph'].setValue(15);
    expect(req.form.controls['ph'].invalid).toBeTrue();

    req.form.controls['ionicStrength'].setValue(0.6);
    expect(req.form.controls['ionicStrength'].invalid).toBeTrue();
  });

  it('serializes smiles and keggId reactions cleanly without cross-mode fields', () => {
    const req = new ThermodynamicalFeasibilityRequest();
    req.form.controls['reactionInputType'].setValue('smiles');
    req.removeReaction(0);
    req.form.controls['reactions'].at(0).controls['reactionSmiles']?.setValue('CCO>>CC=O');

    const smilesBody = JSON.parse(req.toRequestBody().job_info);
    expect(smilesBody.reactions).toEqual([{ type: 'smiles', smiles: 'CCO>>CC=O' }]);

    req.form.controls['reactionInputType'].setValue('keggId');
    req.removeReaction(0);
    const rxn = req.form.controls['reactions'].at(0);
    rxn.controls['reactionKeggId']?.setValue('C00001 + C00002 <=> N00001');
    rxn.controls['containNovelMolecule']?.setValue(true);
    rxn.controls['novelMolecules']?.at(0).controls['value'].setValue('CCO');
    const keggBody = JSON.parse(req.toRequestBody().job_info);
    expect(keggBody.reactions).toEqual([
      {
        type: 'keggId',
        reaction_keggid: 'C00001 + C00002 <=> N00001',
        add_info: { N00001: 'CCO' },
      },
    ]);

    // Toggling off novel molecules removes all entries and preserves validity on remaining rows when deleting
    rxn.controls['containNovelMolecule']?.setValue(false);
    expect(rxn.controls['novelMolecules']?.length).toBe(0);
    expect(JSON.parse(req.toRequestBody().job_info).reactions).toEqual([
      {
        type: 'keggId',
        reaction_keggid: 'C00001 + C00002 <=> N00001',
        add_info: {},
      },
    ]);
  });

  it('keeps validators on remaining novel molecules when removing a row', () => {
    const req = new ThermodynamicalFeasibilityRequest();
    const rxn = req.form.controls['reactions'].at(0);
    rxn.controls['containNovelMolecule']?.setValue(true);
    req.addNovelMolecule(rxn);
    rxn.controls['novelMolecules']?.at(0).controls['value'].setValue('CCO');
    rxn.controls['novelMolecules']?.at(1).controls['value'].setValue('');
    req.removeNovelMolecule(rxn, 0);

    expect(rxn.controls['novelMolecules']?.length).toBe(1);
    expect(rxn.controls['novelMolecules']?.at(0).invalid).toBeTrue();
  });

  it('recognizes the example strictly and handles stringified numeric values', () => {
    const req = new ThermodynamicalFeasibilityRequest().exampleRequest();
    req.form.controls['ph'].setValue('7' as any);
    req.form.controls['ionicStrength'].setValue('0.1' as any);
    expect(req.isExampleUsed()).toBeTrue();

    req.form.controls['reactions'].at(0).controls['containNovelMolecule']?.setValue(false);
    expect(req.isExampleUsed()).toBeFalse();
  });
});
