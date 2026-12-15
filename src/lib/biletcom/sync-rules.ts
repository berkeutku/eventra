// Senkron kuralları (veritabanı içermez, test edilebilir).

// Bir çalıştırmada aktif kayıtların yarısından fazlası kaybolursa (API arızası olabilir) hiçbir şey pasifleşmez.
export function dropGuardTriggered(previousActive: number, valid: number): boolean {
  return previousActive >= 10 && valid < previousActive * 0.5;
}
