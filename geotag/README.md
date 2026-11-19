# Geotag

Jogo de "quente ou frio" com GPS para o curso técnico de Eletrônica. O celular envia a posição ao Arduino por Bluetooth (BLE), e o Arduino responde com dicas. Os alunos programam o Arduino; este web app é o juiz.

- **Jogo (alunos):** `index.html`
- **Professor:** `professor.html`
- **Protocolo para os alunos:** [`protocolo_geotag.md`](protocolo_geotag.md)
- **Plano de desenvolvimento:** [`PLANO.md`](PLANO.md)


## 1. Dia do jogo

1. Os alunos abrem o link **no Chrome**, no Wi-Fi da escola (depois disso o app funciona sem internet).
2. Confira a data do gabarito na tela e digite a senha em cada celular.
3. Os alunos tocam em **Conectar** e escolhem o módulo BLE do grupo. O cronômetro começa na primeira resposta do Arduino.
4. No fim, o resultado aparece na tela com um comprovante e vai para o Google Forms.
5. Para conferir um comprovante, use **Verificar um comprovante** em `professor.html`.
