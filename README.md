# 해부생리학 메타인지 스터디 (A&P 2e)

[OpenStax *Anatomy and Physiology 2e*](https://openstax.org/books/anatomy-and-physiology-2e/pages/1-introduction)의 28개 챕터 구조를 따라 만든 **한국어 학습 웹앱**입니다. 읽기만 하는 공부 대신, 직관 → 인출 → 점검 순서로 설계했습니다.

**배포 주소:** https://jeonck.github.io/anatomy-physiology-study/

## 기능
**한국어 / English 토글**: 우측 상단 버튼(EN / 한국어)으로 UI와 콘텐츠 전체를 전환합니다. 카드 진도와 퀴즈 기록은 언어와 무관하게 공유됩니다.

| 탭 | 내용 |
|---|---|
| 교재 | 챕터별 직관 한 줄, 섹션 요약(비유 포함), 핵심 용어, 기억술, 원문 링크 |
| 카드 | 간격 반복(1·3·7·14·30일) 플래시카드. 답을 보기 전 **알겠다/애매/모르겠다를 예측**하고 실제 결과와 비교 |
| 퀴즈 | 4지선다 + **확신도(찍었다/반반/확신)**. 확신 오답은 ‘착각 노트’에 저장되어 약점 퀴즈에 우선 출제 |
| 백지복습 | 점수 예측 → 책 덮고 쓰기 → 핵심 포인트 체크 → 예측과 실제 비교 |
| 암기법 | 챕터별 두문자·연상법, 의학용어 어근 68개 |
| 내 기록 | 확신도 보정 그래프, 챕터별 숙달도, 착각 노트, JSON 내보내기/가져오기 |

콘텐츠(한국어·영어 각각): 28 챕터 · 113 섹션 · 336 용어 카드 + 어근 68개 · 140 퀴즈 문항

## 구조
빌드 없는 정적 사이트입니다 (`index.html`, `style.css`, `app.js`, `data/*.js`). 학습 기록은 브라우저 `localStorage`에만 저장되며 서버로 전송되지 않습니다.

로컬 실행: `python3 -m http.server` 후 http://localhost:8000

챕터 추가·수정은 `data/unitN.js`(한국어)와 `data/enN.js`(영어, `AP.en[id]`)를 함께 편집하세요. 영어 데이터는 용어 카드·퀴즈의 개수와 순서가 한국어와 같아야 합니다.

## 라이선스와 출처
- 원본: OpenStax, *Anatomy and Physiology 2e* (J. Gordon Betts, Kelly A. Young, James A. Wise, Eddie Johnson, Brandon Poe, Dean H. Kruse, Oksana Korol, Jody E. Johnson, Mark Womble, Peter DeSaix), CC BY-NC-SA 4.0.
- 본 저장소는 원본의 구조를 따라 한국어로 **요약·재구성한 비상업적 파생물**이며 동일한 **CC BY-NC-SA 4.0**으로 공개합니다. OpenStax와 라이스 대학의 승인·보증을 받지 않았습니다.
- OpenStax의 안내에 따라, 이 저장소의 콘텐츠를 대규모 언어모델 학습이나 생성형 AI 서비스에 투입하지 마세요.
- 학습 보조용입니다. 정확한 정의와 그림은 원문 교재로 확인하세요.
