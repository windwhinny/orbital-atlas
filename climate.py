"""Rebuild the bundled air-temperature field using numpy and netCDF4.
Source: https://downloads.psl.noaa.gov/Datasets/ncep.reanalysis.derived/surface_gauss/air.2m.mon.ltm.1991-2020.nc
Usage: python climate.py air.nc
"""
from pathlib import Path
import netCDF4 as nc
import numpy as np
import sys, zlib, struct

with nc.Dataset(sys.argv[1]) as ds:
    lat = ds['lat'][:].data[::-1]
    air = ds['air'][:].filled(np.nan)[:,::-1,:] - 273.15
    assert air.shape == (12,94,192) and np.all(np.isfinite(air))
    assert np.allclose(ds['lon'][:],np.arange(192)*1.875)
    print('88.54 N, Jan-Dec:',air[:,-1,:].mean(axis=1).round(2))
# Add a single longitude-independent value at each pole. Sample 1° latitude rows.
grid=np.vstack([np.interp(np.arange(-90,91),np.r_[-90,lat,90],
                np.r_[month[0].mean(),col,month[-1].mean()])
                for month in air for col in month.T]).reshape(12,192,181).transpose(0,2,1)
# South-to-north row order matched by flipY=false. Columns start at 180° W.
encoded=np.rint((np.roll(grid,96,axis=2)+80)*2).clip(0,255).astype('uint8')
def chunk(tag,data):
    return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data))
result=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',192,181*12,8,0,0,0,0))
result+=chunk(b'IDAT',zlib.compress(b''.join(b'\0'+row.tobytes() for row in encoded.reshape(-1,192)),9))+chunk(b'IEND',b'')
Path(__file__).with_name('assets').joinpath('climate.png').write_bytes(result)
