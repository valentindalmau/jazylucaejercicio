import sys


def solve(d, I, V, R):
    n = len(d)

    def green_at_or_after(i, a):
        # primer instante >= a en que el semaforo i esta en verde
        if a <= I[i]:
            return I[i]
        C = V[i] + R[i]
        ph = (a - I[i]) % C
        return a if ph < V[i] else a - ph + C

    # tiempos de cruce del vehiculo ideal (0 s entre semaforos, respeta luces)
    T = [0.0] * n
    waited = [False] * n
    prev = 0.0
    for i in range(n):
        t = green_at_or_after(i, prev)
        T[i] = t
        waited[i] = t > prev   # el ideal tuvo que esperar?
        prev = t

    if not any(waited):
        return None  # -1: ningun semaforo es cruzable simultaneamente

    # property(s): existe un semaforo donde el ideal espero y C llega <= T[i]
    # (eso equivale a que C lo cruce exactamente en T[i]). Es monotona en s.
    def prop(s):
        prev = 0.0
        for i in range(n):
            arr = prev + d[i] / s
            if waited[i] and arr <= T[i]:
                return True
            prev = green_at_or_after(i, arr)
        return False

    hi = 1.0
    while not prop(hi):
        hi *= 2.0
        if hi > 1e19:
            return None
    lo = 0.0
    for _ in range(200):
        mid = (lo + hi) / 2
        if prop(mid):
            hi = mid
        else:
            lo = mid
    return hi


def main():
    data = sys.stdin.read().split()
    idx = 0
    T = int(data[idx]); idx += 1
    out = []
    for _ in range(T):
        n = int(data[idx]); idx += 1
        d = []; I = []; V = []; R = []
        for _ in range(n):
            d.append(int(data[idx])); I.append(int(data[idx + 1]))
            V.append(int(data[idx + 2])); R.append(int(data[idx + 3])); idx += 4
        ans = solve(d, I, V, R)
        out.append("-1" if ans is None else "%.9f" % ans)
    print("\n".join(out))


main()
