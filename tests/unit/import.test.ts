import { describe, it, expect } from 'vitest'
import { entriesFor, guessMapping, parseLevel, SheetError } from '../../src/domain/assessment-import'
import { readCSV } from '../../src/domain/workbook'

describe('leitura de avaliações', () => {
  it('mantém números explícitos, pula ausências e preserva a linha', () => {
    const sheet = readCSV(
      '\ufeff"Competência";"Ana";"João"\r\n"Marca › Item · POC";0;\r\n\r\n"Outra";;"Autônomo"',
    )
    expect(entriesFor(sheet, guessMapping(sheet))).toEqual([
      { line: 2, skill: 'Marca › Item · POC', person: 'Ana', level: '0' },
      { line: 4, skill: 'Outra', person: 'João', level: 'Autônomo' },
    ])
  })
  it('reconhece a tabela em outra ordem com separador e aspas internas', () => {
    const sheet = readCSV('Nível,Competência,Nome\n2,"Venda, ""POC""",Ana\n,Fim,João')
    const mapping = guessMapping(sheet)
    expect(mapping.layout).toBe('table')
    expect(entriesFor(sheet, mapping)).toEqual([
      { line: 2, person: 'Ana', level: '2', skill: 'Venda, "POC"' },
    ])
    expect(() => entriesFor(sheet, { ...mapping, skill: mapping.level })).toThrow(SheetError)
  })
  it('rejeita fórmulas, quantidade excessiva de colunas e dados inválidos', () => {
    for (const data of [
      'A,B\nC," =123"',
      'A,B\nC,"+SOMA()"',
      'A;B\nC;@F',
      'A;B\nC;1;2',
      'A;B\nC;"2',
      'A;B\nC;' + 'á'.repeat(501),
      new Array(201).fill('A').join(';') + '\nx;1',
    ]) {
      expect(() => readCSV(data)).toThrow(SheetError)
    }
  })
  it('converte somente a escala prevista', () => {
    expect(
      [
        '0',
        '1',
        '2',
        '3',
        '4',
        'BASICO',
        'Autônomo',
        '2 · Assistido',
        'Sem conhecimento',
        '4.1',
        '00',
        'A',
        '',
      ].map(parseLevel),
    ).toEqual([0, 1, 2, 3, 4, 1, 3, 2, 0, -1, -1, -1, -1])
  })
})
