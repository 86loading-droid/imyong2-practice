"""Claude 연습실(아티팩트) 원본 index.html -> 공개 주소용 index.html.
사용: python3 tools/build.py <아티팩트 원본 index.html>  (저장소 루트에서 실행)
아티팩트를 고칠 때마다 이 스크립트로 변환해 main 에 올리면 GitHub Pages 가 자동 배포합니다."""
import sys, re, pathlib
src = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')
cfg = pathlib.Path('config.js').read_text(encoding='utf-8').strip()
head = ('<!doctype html>\n<html lang="ko"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        '<meta name="robots" content="noindex">\n'
        '<meta name="description" content="특수교사 임용 2차 심층면접·수업실연 연습">\n'
        '<script>' + cfg + '</script>\n</head><body>\n')
out = head + src + '\n</body></html>\n'
pathlib.Path('index.html').write_text(out, encoding='utf-8')
print('index.html', len(out))
