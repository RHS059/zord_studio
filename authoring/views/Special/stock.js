import {renderAsset} from '../buffers.js'
import {prepareThunderStock} from '../../../src/companion.js'

// Load the same finished animal castings before inventorying the donor.
// The transformation code may only move those existing pieces.
export async function specialAsset(data,offsets,index,key){
 const asset=await renderAsset(data,offsets,index[key])
 if(key==='Thunder'||key==='MegaTiger')prepareThunderStock(asset.scene,key,'Enamel')
 return asset
}
