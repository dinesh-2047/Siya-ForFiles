class Capture extends AudioWorkletProcessor {
 constructor(){super();this.samples=new Float32Array(1600);this.used=0}
 process(inputs){
 const channel=inputs[0]?.[0]
 if(channel)for(const value of channel){
 this.samples[this.used++]=value
 if(this.used===1600){this.port.postMessage(this.samples);this.used=0}
 }
 return true
 }
}
registerProcessor('siya-capture',Capture)
