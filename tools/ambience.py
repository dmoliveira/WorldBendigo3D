"""Render original looping stereo beds. Requires numpy, scipy and ffmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

rate = 44100
rng = np.random.default_rng(1881)
target = Path("public/sound")
target.mkdir(exist_ok=True)


def band(lo, hi, length):
    samples = sosfilt(butter(2, [lo, hi], "band", fs=rate, output="sos"), rng.normal(size=length))
    return samples / np.std(samples)


def waves(t, base, spread):
    return np.sin(t * base + np.sin(t * .63) * spread + np.sin(t * 1.7) * .5)


def drop(track, count, volume, low, high):
    """Decaying, upward-sweeping bubble resonances in independent positions."""
    for _ in range(count):
        f = np.exp(rng.uniform(np.log(low), np.log(high)))
        size = int(rate * rng.uniform(.023, .104))
        t = np.arange(size) / rate
        pan = rng.uniform(0, np.pi / 2)
        i = rng.integers(len(track)-size)
        env = np.exp(-6*t*rate/size)*np.minimum(1, t*1800)
        pulse = np.sin(2*np.pi*f*(t+1.2*t*t)) * env * rng.uniform(.1, volume)
        track[i:i+size] += pulse[:, None] * [np.cos(pan), np.sin(pan)]


def make(name, seconds):
    n = (seconds+2)*rate
    t = np.arange(n)/rate
    stereo = np.empty((n,2))
    shared = band(90, 450, n)
    for ch in (0,1):
        breeze = .61 + .17*waves(t, .54, 1.3) + .18*np.sin(t*1.18+ch*.51)
        if name == "park":
            leaves = band(1450, 8900, n)*(.36+.14*waves(t+ch, 2, 1.5))
            air = band(330, 1310, n) + shared*.41 + band(80,240,n)*.25
            cicadas = band(4700, 4800, n)*.085*(.8+.2*np.sin(t*124))*(.5+.5*np.sin(t*1.5+ch))
            samples = breeze*(air+leaves) + cicadas
        elif name == "fountain":
            samples = band(860, 5000, n)*.56 + band(115, 980, n)*.63 + band(3800, 11700, n)*.26
            samples *= .85 + .13*breeze + .046*waves(t+ch, 8., 1.4)
            samples += shared*.24 + band(530, 570, n)*.08
        elif name == "shore":
            wash = (.5+.5*waves(t+ch*.34,2.25,.67))**2
            samples = (.23 + .32*wash)*band(90,550,n) + shared*.23
            samples += (.07+.38*wash)*band(480, 3000,n)*breeze
        elif name == "rain":
            samples = (.71+.25*breeze)*(band(240, 2000,n)+band(1700, 9800,n)*.72+shared*.27)
        elif name == "street":
            samples = shared*.5+band(46,180,n)*.48+band(380,1300,n)*.11
            for at in (4.5,15.6):
                d = t-at+ch*.62
                passby = 1/(1+.36*d*d)
                motor = np.sin(2*np.pi*(94*t-3.3*np.log(np.cosh(d*2.))))
                samples += (motor*.42 + band(90,720,n)*.76 + band(840,3450,n)*.46)*passby
        stereo[:,ch] = samples
    if name == "fountain":
        drop(stereo,4100,2.8,310,2450)
    if name == "shore":
        drop(stereo,690,1.4,190,1640)
    if name == "rain":
        drop(stereo,8100,4,660,5200)
    # Equal-power overlap between the end and start of a continuous sound.
    fade = np.linspace(0,np.pi/2,rate*2)[:,None]
    stereo[:rate*2] = stereo[:rate*2]*np.sin(fade) + stereo[-rate*2:]*np.cos(fade)
    stereo = stereo[:-rate*2]
    stereo *= min(.83/abs(stereo).max(), .108/np.sqrt((stereo**2).mean()))
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "f32le",
                    "-ar", str(rate), "-ac", "2", "-i", "pipe:0", "-c:a", "libmp3lame",
                    "-b:a", "128k", str(target/f"{name}.mp3")],
                   input=stereo.astype("<f4").tobytes(),check=True)
    print(name, seconds, "sec, peak", round(abs(stereo).max(), 3))


for layer, duration in [("park",21),("fountain",15),("shore",19),("street",23),("rain",17)]:
    make(layer,duration)
