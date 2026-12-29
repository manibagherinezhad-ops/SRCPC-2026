// Made-up problems for the demo, each with an AI-style reference and the kind of
// code a team would write. None of them come from the real contest.
const raw = String.raw;

export const PROBLEMS = [
  {
    id: "A", title: "شمارش ستاره‌ها", testCount: 12,
    body: "آسمان امشب در یک رشته نوشته شده است. هر `*` یک ستاره و هر `.` یک نقطهٔ تاریک است. بگو چند ستاره در آسمان دیده می‌شود.",
    input: "یک رشته به طول حداکثر `100000` که فقط از `*` و `.` ساخته شده است.",
    output: "تعداد ستاره‌ها.",
    samples: [["..*.*..*", "3"], ["....", "0"]],
    wrong: ["== '*'", "!= '.' && i"],
    cpp: raw`#include <iostream>
#include <string>
#include <algorithm>

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);

    std::string sky;
    std::cin >> sky;
    std::cout << std::count(sky.begin(), sky.end(), '*') << '\n';
    return 0;
}
`,
    team: raw`#include <bits/stdc++.h>
using namespace std;

int main() {
  string s;
  cin >> s;
  int c = 0;
  for (int i = 0; i < s.size(); i++)
    if (s[i] == '*') c++;
  cout << c;
}
`,
    py: raw`def main():
    sky = input().strip()
    print(sky.count("*"))


if __name__ == "__main__":
    main()
`,
    teamPy: raw`s = input()
c = 0
for x in s:
    if x == '*':
        c += 1
print(c)
`,
  },
  {
    id: "B", title: "گرم و سرد", testCount: 15,
    body: "دمای `n` روز پشت سر هم ثبت شده است. بیشترین اختلاف دما بین دو روز دلخواه را پیدا کن.",
    input: "در خط اول `n` و در خط دوم `n` عدد صحیح می‌آید.\n\n`2 ≤ n ≤ 200000`",
    output: "بیشترین اختلاف دما.",
    samples: [["5\n3 -2 7 4 0", "9"]],
    wrong: ["long long lo = 4e18", "long long lo = 0"],
    cpp: raw`#include <iostream>
#include <algorithm>
#include <limits>

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);

    int n;
    std::cin >> n;
    long long smallest = std::numeric_limits<long long>::max();
    long long largest = std::numeric_limits<long long>::min();
    for (int i = 0; i < n; ++i) {
        long long value;
        std::cin >> value;
        smallest = std::min(smallest, value);
        largest = std::max(largest, value);
    }
    std::cout << largest - smallest << '\n';
    return 0;
}
`,
    team: raw`#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

int main() {
  int n; cin >> n;
  long long lo = 4e18, hi = -4e18;
  while (n--) {
    ll x; cin >> x;
    if (x < lo) lo = x;
    if (x > hi) hi = x;
  }
  cout << hi - lo << endl;
}
`,
    py: raw`def main():
    n = int(input())
    values = list(map(int, input().split()))
    print(max(values) - min(values))


if __name__ == "__main__":
    main()
`,
    teamPy: raw`n = int(input())
a = sorted(map(int, input().split()))
print(a[-1] - a[0])
`,
  },
  {
    id: "C", title: "پرانتزهای هماهنگ", testCount: 20,
    body: "رشته‌ای از پرانتز، کروشه و آکولاد داری. رشته هماهنگ است اگر هر علامتی که باز می‌شود، به‌ترتیب درست بسته شود.",
    input: "یک رشته به طول حداکثر `100000` از نویسه‌های `()[]{}`",
    output: "اگر رشته هماهنگ است `YES` و وگرنه `NO`.",
    samples: [["([]{})", "YES"], ["([)]", "NO"]],
    wrong: ["ok && st.empty()", "ok"],
    cpp: raw`#include <iostream>
#include <string>
#include <vector>

int main() {
    std::string text;
    std::cin >> text;

    std::vector<char> stack;
    bool balanced = true;
    for (char symbol : text) {
        if (symbol == '(') {
            stack.push_back(')');
        } else if (symbol == '[') {
            stack.push_back(']');
        } else if (symbol == '{') {
            stack.push_back('}');
        } else {
            if (stack.empty() || stack.back() != symbol) {
                balanced = false;
                break;
            }
            stack.pop_back();
        }
    }
    std::cout << (balanced && stack.empty() ? "YES" : "NO") << '\n';
    return 0;
}
`,
    team: raw`#include <bits/stdc++.h>
using namespace std;

int main() {
  string s, open = "([{", close = ")]}";
  cin >> s;
  stack<int> st;
  bool ok = true;
  for (auto c : s) {
    int p = open.find(c);
    if (p != -1) st.push(p);
    else {
      int q = close.find(c);
      if (st.size() == 0 || st.top() != q) { ok = false; break; }
      st.pop();
    }
  }
  if (ok && st.empty()) puts("YES");
  else puts("NO");
}
`,
    py: raw`def main():
    pairs = {"(": ")", "[": "]", "{": "}"}
    stack = []
    for symbol in input().strip():
        if symbol in pairs:
            stack.append(pairs[symbol])
        elif not stack or stack.pop() != symbol:
            print("NO")
            return
    print("NO" if stack else "YES")


if __name__ == "__main__":
    main()
`,
    teamPy: raw`s = input()
old = None
while s != old:
    old = s
    s = s.replace('()', '').replace('[]', '').replace('{}', '')
print('YES' if s == '' else 'NO')
`,
  },
  {
    id: "D", title: "پله‌های رصدخانه", testCount: 18,
    body: "رصدخانه `n` پله دارد. در هر قدم یک، دو یا سه پله بالا می‌روی. به چند روش می‌توانی به بالا برسی؟",
    input: "یک عدد `n`.\n\n`1 ≤ n ≤ 1000000`",
    output: "باقی‌ماندهٔ تعداد روش‌ها بر `1000000007`",
    samples: [["4", "7"], ["1", "1"]],
    wrong: ["f[2] = 2", "f[2] = 1"],
    cpp: raw`#include <iostream>
#include <vector>

int main() {
    const int MOD = 1000000007;
    int n;
    std::cin >> n;

    std::vector<long long> ways(n + 1, 0);
    ways[0] = 1;
    for (int step = 1; step <= n; ++step) {
        for (int jump = 1; jump <= 3; ++jump) {
            if (step >= jump) {
                ways[step] = (ways[step] + ways[step - jump]) % MOD;
            }
        }
    }
    std::cout << ways[n] << '\n';
    return 0;
}
`,
    team: raw`#include <bits/stdc++.h>
using namespace std;

long long f[1000006];

int main() {
  int n;
  cin >> n;
  f[0] = 1; f[1] = 1; f[2] = 2;
  for (int i = 3; i <= n; i++)
    f[i] = (f[i-1] + f[i-2] + f[i-3]) % 1000000007;
  cout << f[n];
}
`,
    slow: raw`#include <bits/stdc++.h>
using namespace std;

long long f(int n) {
  if (n < 0) return 0;
  if (n == 0) return 1;
  return (f(n-1) + f(n-2) + f(n-3)) % 1000000007;
}

int main() {
  int n;
  cin >> n;
  cout << f(n);
}
`,
  },
  {
    id: "E", title: "راه خانه", testCount: 24,
    body: "نقشهٔ شهر یک جدول است. `.` خیابان و `#` دیوار است. از خانهٔ بالا-چپ شروع می‌کنی و در هر قدم به یکی از چهار خانهٔ کناری می‌روی. کمترین تعداد قدم تا خانهٔ پایین-راست را پیدا کن.",
    input: "در خط اول `n` و `m` و سپس `n` خط به طول `m`.\n\n`1 ≤ n, m ≤ 1000`",
    output: "کمترین تعداد قدم، یا `-1` اگر راهی نیست.",
    samples: [["3 4\n..#.\n#...\n...#", "-1"], ["2 3\n..#\n#..", "3"]],
    wrong: ["d[n-1][m-1]", "d[n-1][m-1] + 1"],
    cpp: raw`#include <iostream>
#include <queue>
#include <string>
#include <vector>

int main() {
    int rows, columns;
    std::cin >> rows >> columns;
    std::vector<std::string> grid(rows);
    for (auto& line : grid) {
        std::cin >> line;
    }

    std::vector<std::vector<int>> distance(rows, std::vector<int>(columns, -1));
    std::queue<std::pair<int, int>> queue;
    distance[0][0] = 0;
    queue.push({0, 0});
    const int dr[] = {1, -1, 0, 0};
    const int dc[] = {0, 0, 1, -1};
    while (!queue.empty()) {
        auto [row, column] = queue.front();
        queue.pop();
        for (int direction = 0; direction < 4; ++direction) {
            int nextRow = row + dr[direction];
            int nextColumn = column + dc[direction];
            if (nextRow < 0 || nextRow >= rows || nextColumn < 0 || nextColumn >= columns) continue;
            if (grid[nextRow][nextColumn] == '#' || distance[nextRow][nextColumn] != -1) continue;
            distance[nextRow][nextColumn] = distance[row][column] + 1;
            queue.push({nextRow, nextColumn});
        }
    }
    std::cout << distance[rows - 1][columns - 1] << '\n';
    return 0;
}
`,
    team: raw`#include <bits/stdc++.h>
using namespace std;

int n, m, d[1005][1005];
string s[1005];

int main() {
  cin >> n >> m;
  for (int i = 0; i < n; i++) cin >> s[i];
  memset(d, -1, sizeof d);
  queue<int> q;
  q.push(0);
  d[0][0] = 0;
  while (q.size()) {
    int x = q.front() / m, y = q.front() % m;
    q.pop();
    for (int i = -1; i <= 1; i++)
      for (int j = -1; j <= 1; j++) {
        if (abs(i) + abs(j) != 1) continue;
        int a = x + i, b = y + j;
        if (a >= 0 && b >= 0 && a < n && b < m && s[a][b] == '.' && d[a][b] < 0) {
          d[a][b] = d[x][y] + 1;
          q.push(a * m + b);
        }
      }
  }
  cout << d[n-1][m-1];
}
`,
  },
  {
    id: "F", title: "نوبت تلسکوپ", testCount: 22,
    body: "هر گروه می‌خواهد از زمان `l` تا `r` پشت تلسکوپ باشد. دو گروه نمی‌توانند هم‌زمان از آن استفاده کنند، ولی یکی می‌تواند درست در لحظهٔ رفتن دیگری شروع کند. حداکثر به چند گروه نوبت می‌رسد؟",
    input: "در خط اول `n` و سپس `n` خط، هرکدام با دو عدد `l` و `r`.\n\n`1 ≤ n ≤ 200000`",
    output: "بیشترین تعداد گروه‌ها.",
    samples: [["4\n1 3\n2 5\n3 6\n6 8", "3"]],
    wrong: ["p.second >= t", "p.second > t"],
    cpp: raw`#include <algorithm>
#include <iostream>
#include <vector>

struct Interval {
    long long start;
    long long finish;
};

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);

    int n;
    std::cin >> n;
    std::vector<Interval> intervals(n);
    for (auto& interval : intervals) {
        std::cin >> interval.start >> interval.finish;
    }
    std::sort(intervals.begin(), intervals.end(), [](const Interval& a, const Interval& b) {
        return a.finish < b.finish;
    });

    int selected = 0;
    long long lastFinish = -1;
    for (const auto& interval : intervals) {
        if (interval.start >= lastFinish) {
            ++selected;
            lastFinish = interval.finish;
        }
    }
    std::cout << selected << '\n';
    return 0;
}
`,
    team: raw`#include <bits/stdc++.h>
using namespace std;

int main() {
  int n;
  scanf("%d", &n);
  vector<pair<int,int>> v;
  for (int i = 0; i < n; i++) {
    int l, r;
    scanf("%d%d", &l, &r);
    v.push_back({r, l});
  }
  sort(v.begin(), v.end());
  int t = -1, ans = 0;
  for (auto p : v)
    if (p.second >= t) ans++, t = p.first;
  printf("%d\n", ans);
}
`,
  },
  {
    id: "G", title: "نور بازه", testCount: 20,
    body: "روشنایی `n` ستاره در یک ردیف داده شده است. به `q` پرسش جواب بده: مجموع روشنایی ستاره‌های `l` تا `r` چقدر است؟",
    input: "در خط اول `n` و `q`، در خط دوم `n` عدد، و سپس `q` خط با دو عدد `l` و `r`.\n\n`1 ≤ n, q ≤ 200000`",
    output: "برای هر پرسش، پاسخ را در یک خط بنویس.",
    samples: [["5 2\n1 2 3 4 5\n2 4\n1 5", "9\n15"]],
    wrong: ["s[r] - s[l-1]", "s[r] - s[l]"],
    cpp: raw`#include <iostream>
#include <vector>

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);

    int n, q;
    std::cin >> n >> q;
    std::vector<long long> prefix(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        long long value;
        std::cin >> value;
        prefix[i] = prefix[i - 1] + value;
    }
    while (q--) {
        int left, right;
        std::cin >> left >> right;
        std::cout << prefix[right] - prefix[left - 1] << '\n';
    }
    return 0;
}
`,
    team: raw`#include <bits/stdc++.h>
using namespace std;
#define ll long long
ll s[200005];

int main() {
  int n, q;
  scanf("%d %d", &n, &q);
  for (int i = 1; i <= n; i++) {
    scanf("%lld", &s[i]);
    s[i] += s[i-1];
  }
  for (int i = 0; i < q; i++) {
    int l, r;
    scanf("%d %d", &l, &r);
    printf("%lld\n", s[r] - s[l-1]);
  }
}
`,
    slow: raw`#include <bits/stdc++.h>
using namespace std;

int main() {
  int n, q;
  cin >> n >> q;
  vector<int> a(n);
  for (auto &x : a) cin >> x;
  while (q--) {
    int l, r;
    cin >> l >> r;
    long long t = 0;
    for (int i = l - 1; i < r; i++) t += a[i];
    cout << t << endl;
  }
}
`,
    py: raw`import sys
from itertools import accumulate


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, q = data[0], data[1]
    prefix = [0] + list(accumulate(data[2:2 + n]))
    answers = []
    position = 2 + n
    for _ in range(q):
        left, right = data[position], data[position + 1]
        position += 2
        answers.append(prefix[right] - prefix[left - 1])
    print("\n".join(map(str, answers)))


if __name__ == "__main__":
    main()
`,
    teamPy: raw`n, q = map(int, input().split())
a = list(map(int, input().split()))
p = [0]
for x in a:
    p.append(p[-1] + x)
for i in range(q):
    l, r = map(int, input().split())
    print(p[r] - p[l-1])
`,
  },
  {
    id: "H", title: "پیام بی‌تکرار", testCount: 26,
    body: "پیامی از فضا رسیده است. طول بلندترین تکهٔ پیوستهٔ پیام را پیدا کن که هیچ حرفی در آن تکرار نشده باشد.",
    input: "یک رشته از حروف کوچک انگلیسی به طول حداکثر `200000`",
    output: "طول بلندترین تکهٔ بدون تکرار.",
    samples: [["abcabcbb", "3"], ["zzz", "1"]],
    wrong: ["r - l + 1", "r - l"],
    cpp: raw`#include <algorithm>
#include <array>
#include <iostream>
#include <string>

int main() {
    std::string message;
    std::cin >> message;

    std::array<int, 256> lastSeen;
    lastSeen.fill(-1);
    int best = 0;
    int windowStart = 0;
    for (int i = 0; i < static_cast<int>(message.size()); ++i) {
        unsigned char symbol = message[i];
        windowStart = std::max(windowStart, lastSeen[symbol] + 1);
        lastSeen[symbol] = i;
        best = std::max(best, i - windowStart + 1);
    }
    std::cout << best << '\n';
    return 0;
}
`,
    team: raw`#include <bits/stdc++.h>
using namespace std;

int cnt[200];

int main() {
  string s;
  cin >> s;
  int l = 0, ans = 0;
  for (int r = 0; r < s.size(); r++) {
    cnt[s[r]]++;
    while (cnt[s[r]] > 1) cnt[s[l++]]--;
    ans = max(ans, r - l + 1);
  }
  cout << ans << "\n";
}
`,
  },
];

// The same code with its names changed, as someone who copies would hand it in.
export function disguise(source) {
  const names = { sky: "str", smallest: "mn", largest: "mx", value: "x", values: "arr", text: "s", stack: "st", symbol: "ch", balanced: "ok", ways: "dp", step: "i", jump: "j", rows: "n", columns: "m", grid: "g", distance: "dist", queue: "q", direction: "k", nextRow: "nr", nextColumn: "nc", intervals: "segs", selected: "ans", lastFinish: "last", prefix: "pre", left: "l", right: "r", message: "s", lastSeen: "pos", windowStart: "start", best: "res" };
  // std::queue and #include <stack> are not the author's names
  return source.split("\n").map((line) => line.startsWith("#") ? line
    : line.replace(/(?<!std::)\b[A-Za-z]+\b/g, (word) => Object.hasOwn(names, word) ? names[word] : word)).join("\n");
}
